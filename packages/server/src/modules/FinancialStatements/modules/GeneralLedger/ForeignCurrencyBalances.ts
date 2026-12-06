import { Inject, Injectable } from '@nestjs/common';
import { IsDateString, Matches } from 'class-validator';
import { raw } from 'objection';
import { AccountingBasis } from '@/common/types/AccountingBasis';
import { ACCOUNT_TYPE } from '@/modules/Accounts/Accounts.constants';
import { AccountTransaction } from '@/modules/Accounts/models/AccountTransaction.model';
import { TenantModelProxy } from '@/modules/System/models/TenantBaseModel';
import { TenancyContext } from '@/modules/Tenancy/TenancyContext.service';

export class ForeignCurrencyBalancesQuery {
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  asDate: string;
}

interface ForeignCurrencyBalance {
  id: number;
  name: string;
  currencyCode: string;
  bookBalance: string | number;
  foreignBalance: string | number;
  invalidEntries: string | number;
}

const monetaryAccountTypes = [
  ACCOUNT_TYPE.CASH,
  ACCOUNT_TYPE.BANK,
  ACCOUNT_TYPE.CREDIT_CARD,
  ACCOUNT_TYPE.ACCOUNTS_RECEIVABLE,
  ACCOUNT_TYPE.ACCOUNTS_PAYABLE,
];

@Injectable()
export class ForeignCurrencyBalances {
  constructor(
    @Inject(AccountTransaction.name)
    private readonly transactions: TenantModelProxy<typeof AccountTransaction>,
    private readonly tenancyContext: TenancyContext,
  ) {}

  async asOf(asDate: string) {
    const { baseCurrency } = await this.tenancyContext.getTenantMetadata();
    // Ledger debits and credits are stored in base currency. Base-currency
    // adjustments affect book value without changing the foreign units held.
    const signed = '(COALESCE(??, 0) - COALESCE(??, 0))';
    const amountColumns = ['entry.debit', 'entry.credit'];
    const positions = await this.transactions()
      .query()
      .alias('entry')
      .join('accounts as account', 'account.id', 'entry.account_id')
      .whereIn('account.account_type', monetaryAccountTypes)
      .whereNot('account.currency_code', baseCurrency)
      .whereNot('account.currency_code', '')
      .modify('filterDateRange', null, asDate)
      .modify('filterByBasis', AccountingBasis.Accrual)
      .select('account.id', 'account.name', 'account.currency_code')
      .select(
        raw('SUM(' + signed + ') AS ??', [...amountColumns, 'bookBalance']),
      )
      .select(
        raw(
          'ROUND(SUM(CASE WHEN ?? = ?? AND ?? > 0 THEN ' +
            signed +
            ' / ?? ELSE 0 END), 8) AS ??',
          [
            'entry.currencyCode',
            'account.currencyCode',
            'entry.exchangeRate',
            ...amountColumns,
            'entry.exchangeRate',
            'foreignBalance',
          ],
        ),
      )
      .select(
        raw(
          'SUM(CASE WHEN ?? IS NULL OR ?? NOT IN (??, ?) ' +
            'OR (?? = ?? AND (?? IS NULL OR ?? <= 0)) ' +
            'THEN 1 ELSE 0 END) AS ??',
          [
            'entry.currencyCode',
            'entry.currencyCode',
            'account.currencyCode',
            baseCurrency,
            'entry.currencyCode',
            'account.currencyCode',
            'entry.exchangeRate',
            'entry.exchangeRate',
            'invalidEntries',
          ],
        ),
      )
      .groupBy('account.id', 'account.name', 'account.currency_code')
      .orderBy('account.currency_code', 'asc')
      .orderBy('account.name', 'asc')
      .castTo<ForeignCurrencyBalance[]>();

    return {
      baseCurrency,
      asDate,
      accounts: positions
        .map((position) => ({
          id: position.id,
          name: position.name,
          currencyCode: position.currencyCode,
          bookBalance: Number(position.bookBalance),
          foreignBalance: Number(position.foreignBalance),
          hasInvalidEntries: Number(position.invalidEntries) > 0,
        }))
        .filter(
          (position) =>
            position.hasInvalidEntries ||
            position.bookBalance !== 0 ||
            position.foreignBalance !== 0,
        ),
    };
  }
}
