import {
  Button,
  Callout,
  FormGroup,
  InputGroup,
  Spinner,
} from '@blueprintjs/core';
import { useQuery } from '@tanstack/react-query';
import moment from 'moment';
import React from 'react';
import intl from 'react-intl-universal';
import { DashboardPageContent, FinancialStatement } from '@/components';
import { useAuthOrganizationId, useAuthToken } from '@/hooks/state';
import { FinancialStatementHeader } from '../FinancialStatementHeader';
import './UnrealizedGainOrLoss.scss';

interface ForeignBalance {
  id: number;
  name: string;
  currency_code: string;
  foreign_balance: number;
  book_balance: number;
  has_invalid_entries: boolean;
}

interface ForeignBalances {
  base_currency: string;
  accounts: ForeignBalance[];
}

export function UnrealizedGainOrLoss() {
  const [asDate, setAsDate] = React.useState(() =>
    moment().format('YYYY-MM-DD'),
  );
  const [pendingDate, setPendingDate] = React.useState(asDate);
  const [customizing, setCustomizing] = React.useState(false);
  const organizationId = useAuthOrganizationId();
  const token = useAuthToken();
  const balances = useQuery<ForeignBalances>({
    queryKey: ['foreign-currency-balances', organizationId, asDate],
    enabled: Boolean(organizationId && token),
    queryFn: async ({ signal }) => {
      const search = new URLSearchParams({ as_date: asDate });
      const response = await fetch(
        '/api/reports/general-ledger/foreign-currency-balances?' + search,
        {
          signal,
          headers: {
            Authorization: 'Bearer ' + token,
            'organization-id': String(organizationId),
          },
        },
      );
      if (!response.ok) {
        throw new Error('Foreign currency balances request failed.');
      }
      return response.json();
    },
  });

  return (
    <DashboardPageContent>
      <FinancialStatement>
        <FinancialStatementHeader
          isOpen={customizing}
          drawerProps={{ onClose: () => setCustomizing(false) }}
        >
          <form
            className="unrealized-fx__date"
            onSubmit={(event) => {
              event.preventDefault();
              setAsDate(pendingDate);
              setCustomizing(false);
            }}
          >
            <FormGroup
              label={intl.get('as_of_date').d('As of date')}
              labelFor="unrealized-fx-date"
            >
              <InputGroup
                id="unrealized-fx-date"
                type="date"
                required
                value={pendingDate}
                onChange={(event) => setPendingDate(event.target.value)}
              />
            </FormGroup>
            <Button
              type="submit"
              intent="primary"
              text={intl.get('calculate_report').d('Calculate Report')}
            />
          </form>
        </FinancialStatementHeader>
        <section
          className="unrealized-fx"
          aria-labelledby="unrealized-fx-title"
        >
          <div className="unrealized-fx__header">
            <div>
              <h2 id="unrealized-fx-title">
                {intl
                  .get('unrealized_fx.title')
                  .d('Unrealized Exchange Gain or Loss')}
              </h2>
              <p>
                {intl.get('as_of_date').d('As of date')}{' '}
                <time dateTime={asDate}>{asDate}</time>
              </p>
            </div>
            <Button
              outlined
              icon="filter"
              text={intl.get('customize_report').d('Customize Report')}
              onClick={() => {
                setPendingDate(asDate);
                setCustomizing(true);
              }}
            />
          </div>
          {balances.isLoading && <Spinner size={24} />}
          {balances.isError && (
            <Callout intent="danger" role="alert">
              {intl
                .get('unrealized_fx.load_error')
                .d(
                  'Could not load foreign currency balances for the selected date.',
                )}
            </Callout>
          )}
          {balances.data && (
            <ClosingRates
              key={organizationId + ':' + asDate}
              balances={balances.data}
            />
          )}
        </section>
      </FinancialStatement>
    </DashboardPageContent>
  );
}

function ClosingRates({ balances }: { balances: ForeignBalances }) {
  const [rates, setRates] = React.useState<Record<string, string>>({});
  const { accounts, base_currency: baseCurrency } = balances;
  const currencies = [
    ...new Set(
      accounts
        .filter((account) => account.foreign_balance !== 0)
        .map((account) => account.currency_code),
    ),
  ].sort();
  const formatAmount = (amount: number, currency: string) =>
    new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      currencyDisplay: 'code',
    }).format(amount || 0);
  const rows = accounts.map((account) => {
    const rate = Number(rates[account.currency_code]);
    const closing =
      account.foreign_balance === 0 ? 0 : account.foreign_balance * rate;
    const gain = closing - account.book_balance;
    return {
      ...account,
      closing,
      gain,
      canCalculate:
        !account.has_invalid_entries &&
        Number.isFinite(gain) &&
        (account.foreign_balance === 0 || rate > 0),
    };
  });
  const hasInvalidEntries = accounts.some(
    (account) => account.has_invalid_entries,
  );
  const hasMissingRate = currencies.some((currency) => {
    const rate = Number(rates[currency]);
    return !Number.isFinite(rate) || rate <= 0;
  });
  const canCalculateTotal = rows.every((row) => row.canCalculate);
  const net = rows.reduce((total, account) => total + account.gain, 0);

  if (accounts.length === 0) {
    return (
      <Callout>
        {intl
          .get('unrealized_fx.empty')
          .d('No foreign currency balances for the selected date.')}
      </Callout>
    );
  }

  return (
    <>
      {currencies.length > 0 && (
        <>
          <h3>{intl.get('unrealized_fx.closing_rates').d('Closing rates')}</h3>
          <div className="unrealized-fx__rates">
            {currencies.map((currency) => {
              const id = 'unrealized-fx-rate-' + currency;
              const value = rates[currency] ?? '';
              const invalid =
                value !== '' &&
                (!Number.isFinite(Number(value)) || Number(value) <= 0);
              return (
                <FormGroup
                  key={currency}
                  labelFor={id}
                  label={intl
                    .get('unrealized_fx.rate_label', {
                      base: baseCurrency,
                      foreign: currency,
                    })
                    .d(baseCurrency + ' per 1 ' + currency)}
                  intent={invalid ? 'danger' : 'none'}
                >
                  <InputGroup
                    id={id}
                    type="number"
                    inputMode="decimal"
                    step="any"
                    min="0"
                    required
                    value={value}
                    aria-invalid={invalid}
                    intent={invalid ? 'danger' : 'none'}
                    onChange={(event) =>
                      setRates({ ...rates, [currency]: event.target.value })
                    }
                  />
                </FormGroup>
              );
            })}
          </div>
        </>
      )}
      {hasInvalidEntries && (
        <Callout intent="warning" role="alert">
          {intl
            .get('unrealized_fx.invalid_entries')
            .d(
              'Some accounts have ledger entries with incomplete currency data. Review those entries to calculate the full report.',
            )}
        </Callout>
      )}
      {hasMissingRate && (
        <p>
          {intl
            .get('unrealized_fx.rate_required')
            .d(
              'Enter a positive closing rate for each currency to calculate the total.',
            )}
        </p>
      )}
      <p className="unrealized-fx__net" role="status">
        <strong>
          {intl.get('unrealized_fx.net').d('Net unrealized gain or loss')}
        </strong>{' '}
        {canCalculateTotal && Number.isFinite(net)
          ? formatAmount(net, baseCurrency)
          : '—'}
      </p>
      <div
        className="unrealized-fx__table"
        tabIndex={0}
        role="region"
        aria-label={intl
          .get('unrealized_fx.balances')
          .d('Foreign currency balances')}
      >
        <table className="bp4-html-table bp4-html-table-striped">
          <thead>
            <tr>
              <th scope="col">{intl.get('account').d('Account')}</th>
              <th scope="col">
                {intl.get('unrealized_fx.foreign_balance').d('Foreign balance')}
              </th>
              <th scope="col">
                {intl.get('unrealized_fx.book_balance').d('Book balance')}
              </th>
              <th scope="col">
                {intl.get('unrealized_fx.closing_value').d('Closing value')}
              </th>
              <th scope="col">
                {intl.get('unrealized_fx.gain_or_loss').d('Gain or loss')}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <th scope="row">{row.name}</th>
                <td>
                  {row.has_invalid_entries
                    ? '—'
                    : formatAmount(row.foreign_balance, row.currency_code)}
                </td>
                <td>{formatAmount(row.book_balance, baseCurrency)}</td>
                <td>
                  {row.canCalculate
                    ? formatAmount(row.closing, baseCurrency)
                    : '—'}
                </td>
                <td>
                  {row.canCalculate
                    ? formatAmount(row.gain, baseCurrency)
                    : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
