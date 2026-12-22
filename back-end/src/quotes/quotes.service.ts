import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import Decimal from 'decimal.js';
import { DataSource, In, Repository } from 'typeorm';
import { Quote } from './entities/quote.entity';
import { QuoteItem } from './entities/quote-item.entity';
import { CreateQuoteDto, UpdateQuoteStatusDto } from './dto/quotes.dto';
import { Product } from '../catalog/entities/product.entity';
import { User } from '../users/entities/user.entity';
import { AuditService } from '../audit/audit.service';
import { FIXED_EXCHANGE_RATE, SettingsService } from '../settings/settings.service';
import { roundKHR, roundUSD } from '../common/currency-policy';

export interface SerializedQuote {
  id: number;
  reference_no: string;
  status: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  valid_until: string | null;
  notes: string;
  exchange_rate: number;
  subtotal: number;
  itemDiscounts: number;
  globalDiscount: number;
  globalDiscountType: 'percent' | 'fixed';
  total: number;
  totalKHR: number;
  created_by_id: number | null;
  created_by: string;
  converted_sale_id: number | null;
  createdAt: string;
  updatedAt: string;
  items: Array<{
    id: number;
    product_id: number | null;
    product_code: string;
    name: string;
    unit: string;
    quantity: number;
    price: number;
    discount: number;
    discountType: 'percent' | 'fixed';
    net_line_total: number;
  }>;
}

@Injectable()
export class QuotesService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Quote) private readonly quoteRepo: Repository<Quote>,
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
    private readonly auditService: AuditService,
    @Optional() private readonly settingsService?: SettingsService,
  ) {}

  private serialize(quote: Quote): SerializedQuote {
    return {
      id: quote.id,
      reference_no: quote.referenceNo,
      status: quote.status,
      customer_name: quote.customerName,
      customer_phone: quote.customerPhone || '',
      customer_address: quote.customerAddress || '',
      valid_until: quote.validUntil,
      notes: quote.notes || '',
      exchange_rate: Number(quote.exchangeRate || FIXED_EXCHANGE_RATE),
      subtotal: Number(quote.subtotal || 0),
      itemDiscounts: Number(quote.itemDiscounts || 0),
      globalDiscount: Number(quote.globalDiscount || 0),
      globalDiscountType: quote.globalDiscountType || 'percent',
      total: Number(quote.total || 0),
      totalKHR: Number(quote.totalKhr || 0),
      created_by_id: quote.createdById,
      created_by: quote.createdBy,
      converted_sale_id: quote.convertedSaleId,
      createdAt: quote.createdAt
        ? quote.createdAt.toISOString()
        : new Date().toISOString(),
      updatedAt: quote.updatedAt
        ? quote.updatedAt.toISOString()
        : new Date().toISOString(),
      items: (quote.items || []).map((item) => ({
        id: item.id,
        product_id: item.productId,
        product_code: item.productCode || '',
        name: item.name,
        unit: item.unit || 'm',
        quantity: Number(item.quantity),
        price: Number(item.price),
        discount: Number(item.discount || 0),
        discountType: item.discountType || 'percent',
        net_line_total: Number(item.netLineTotal),
      })),
    };
  }

  private async nextReferenceNo(): Promise<string> {
    const yearShort = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Phnom_Penh',
      year: '2-digit',
    }).format(new Date());
    const rows = await this.dataSource.query(
      `SELECT nextval('quote_reference_seq') AS seq`,
    );
    const seq = Number(rows?.[0]?.seq || 1);
    return `QT${yearShort}/${String(seq).padStart(4, '0')}`;
  }

  async listQuotes(): Promise<SerializedQuote[]> {
    const quotes = await this.quoteRepo.find({
      relations: ['items'],
      order: { createdAt: 'DESC' },
      take: 200,
    });
    return quotes.map((q) => this.serialize(q));
  }

  async getQuote(id: number): Promise<SerializedQuote> {
    const quote = await this.quoteRepo.findOne({
      where: { id },
      relations: ['items'],
    });
    if (!quote) {
      throw new NotFoundException('Quotation not found');
    }
    return this.serialize(quote);
  }

  async createQuote(
    dto: CreateQuoteDto,
    actor: User,
  ): Promise<SerializedQuote> {
    if (!dto.items?.length) {
      throw new BadRequestException('Quotation requires at least one item.');
    }

    const activeRate = this.settingsService
      ? await this.settingsService.getActiveRateValue()
      : FIXED_EXCHANGE_RATE;
    const rateDec = new Decimal(activeRate);

    const productIds = Array.from(
      new Set(
        dto.items
          .map((i) => i.product_id)
          .filter((id): id is number => typeof id === 'number' && id > 0),
      ),
    );
    const products = productIds.length
      ? await this.productRepo.find({ where: { id: In(productIds) } })
      : [];
    const productMap = new Map(products.map((p) => [p.id, p]));

    let grossSubtotal = new Decimal(0);
    let totalItemDiscounts = new Decimal(0);
    let netAfterItems = new Decimal(0);
    const builtItems: Partial<QuoteItem>[] = [];

    for (const raw of dto.items) {
      if (raw.product_id && !productMap.has(raw.product_id)) {
        throw new BadRequestException(`Referenced product ID ${raw.product_id} does not exist.`);
      }
      const product = raw.product_id ? productMap.get(raw.product_id) : undefined;
      const name = (raw.name || product?.name || '').trim();
      if (!name) {
        throw new BadRequestException('Each quote item must have a product or description.');
      }

      const qty = new Decimal(raw.quantity);
      const unitPrice = new Decimal(
        raw.price !== undefined ? raw.price : Number(product?.price || 0),
      );
      const grossLine = roundUSD(unitPrice.times(qty));
      const discVal = new Decimal(raw.discount || 0);
      const discType = raw.discountType || 'percent';

      let lineDisc = new Decimal(0);
      if (discVal.gt(0)) {
        lineDisc =
          discType === 'percent'
            ? roundUSD(grossLine.times(Decimal.min(discVal, 100)).div(100))
            : roundUSD(Decimal.min(discVal, grossLine));
      }
      const netLine = Decimal.max(0, grossLine.minus(lineDisc));

      grossSubtotal = grossSubtotal.plus(grossLine);
      totalItemDiscounts = totalItemDiscounts.plus(lineDisc);
      netAfterItems = netAfterItems.plus(netLine);

      builtItems.push({
        productId: product?.id ?? raw.product_id ?? null,
        productCode: (raw.product_code || product?.code || '').trim(),
        name,
        unit: (raw.unit || product?.unit || 'm').trim(),
        quantity: qty.toFixed(4),
        price: unitPrice.toFixed(2),
        discount: discVal.toFixed(2),
        discountType: discType,
        netLineTotal: netLine.toFixed(2),
      });
    }

    const globalDiscInput = new Decimal(dto.global_discount || 0);
    const globalDiscType = dto.global_discount_type || 'percent';
    let globalDiscAmount = new Decimal(0);
    if (globalDiscInput.gt(0)) {
      globalDiscAmount =
        globalDiscType === 'percent'
          ? roundUSD(
              netAfterItems.times(Decimal.min(globalDiscInput, 100)).div(100),
            )
          : roundUSD(Decimal.min(globalDiscInput, netAfterItems));
    }

    const finalTotal = roundUSD(Decimal.max(0, netAfterItems.minus(globalDiscAmount)));
    const finalTotalKhr = roundKHR(finalTotal.times(rateDec));
    const referenceNo = await this.nextReferenceNo();

    const quote = this.quoteRepo.create({
      referenceNo,
      status: 'DRAFT',
      customerName: (dto.customer_name || 'Walk-in Client').trim() || 'Walk-in Client',
      customerPhone: (dto.customer_phone || '').trim(),
      customerAddress: (dto.customer_address || '').trim(),
      validUntil: dto.valid_until ? dto.valid_until.trim() : null,
      notes: (dto.notes || '').trim(),
      exchangeRate: rateDec.toFixed(2),
      subtotal: grossSubtotal.toFixed(2),
      itemDiscounts: totalItemDiscounts.toFixed(2),
      globalDiscount: globalDiscInput.toFixed(2),
      globalDiscountType: globalDiscType,
      total: finalTotal.toFixed(2),
      totalKhr: finalTotalKhr.toFixed(0),
      createdById: actor.id,
      createdBy: actor.name || actor.username,
      items: builtItems as QuoteItem[],
    });

    const saved = await this.quoteRepo.save(quote);

    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name || actor.username,
      actorRole: actor.group?.code ?? null,
      action: 'QUOTE_CREATE',
      entityType: 'quote',
      entityId: String(saved.id),
      description: `Created quotation ${saved.referenceNo} for ${saved.customerName} ($${saved.total})`,
      metadata: {
        reference_no: saved.referenceNo,
        total: Number(saved.total),
        items_count: saved.items?.length ?? builtItems.length,
      },
    });

    return this.serialize(saved);
  }

  async updateStatus(
    id: number,
    dto: UpdateQuoteStatusDto,
    actor: User,
  ): Promise<SerializedQuote> {
    const quote = await this.quoteRepo.findOne({
      where: { id },
      relations: ['items'],
    });
    if (!quote) {
      throw new NotFoundException('Quotation not found');
    }

    const role = actor.group?.code;
    if (role !== 'ADMIN' && role !== 'PLATFORM_OWNER' && quote.createdById !== actor.id) {
      throw new ForbiddenException('You can only update quotations you created.');
    }
    if (quote.status === 'CONVERTED') {
      throw new ConflictException('Converted quotations cannot be modified.');
    }

    if (dto.converted_sale_id !== undefined) {
      const saleRows = await this.dataSource.query(
        'SELECT id FROM sales WHERE id = $1',
        [dto.converted_sale_id],
      );
      if (Array.isArray(saleRows) && saleRows.length === 0) {
        throw new BadRequestException(`Referenced sale ID ${dto.converted_sale_id} does not exist.`);
      }
      quote.convertedSaleId = dto.converted_sale_id;
    }

    quote.status = dto.status;

    const saved = await this.quoteRepo.save(quote);

    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name || actor.username,
      actorRole: actor.group?.code ?? null,
      action: 'QUOTE_STATUS_UPDATE',
      entityType: 'quote',
      entityId: String(saved.id),
      description: `Updated quotation ${saved.referenceNo} status to ${saved.status}`,
      metadata: {
        reference_no: saved.referenceNo,
        status: saved.status,
        converted_sale_id: saved.convertedSaleId,
      },
    });

    return this.serialize(saved);
  }

  async deleteQuote(id: number, actor: User): Promise<{ deleted: true; id: number }> {
    const quote = await this.quoteRepo.findOne({ where: { id } });
    if (!quote) {
      throw new NotFoundException('Quotation not found');
    }

    const role = actor.group?.code;
    if (role !== 'ADMIN' && role !== 'PLATFORM_OWNER' && quote.createdById !== actor.id) {
      throw new ForbiddenException('You can only delete quotations you created.');
    }
    if (quote.status === 'CONVERTED') {
      throw new ConflictException('Converted quotations cannot be deleted.');
    }

    await this.quoteRepo.remove(quote);

    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name || actor.username,
      actorRole: role ?? null,
      action: 'QUOTE_DELETE',
      entityType: 'quote',
      entityId: String(id),
      description: `Deleted quotation ${quote.referenceNo}`,
      metadata: { reference_no: quote.referenceNo },
    });

    return { deleted: true, id };
  }
}
