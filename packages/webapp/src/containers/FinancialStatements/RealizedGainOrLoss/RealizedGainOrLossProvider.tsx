import { NonIdealState, Spinner } from '@blueprintjs/core';
import React from 'react';
import intl from 'react-intl-universal';
import { GeneralLedgerProvider } from '../GeneralLedger/GeneralLedgerProvider';
import { DashboardPageContent } from '@/components';
import { useAccounts } from '@/hooks/query';

interface RealizedGainOrLossProviderProps {
  query: Record<string, unknown>;
  children: React.ReactNode;
}

export function RealizedGainOrLossProvider({
  query,
  children,
}: RealizedGainOrLossProviderProps) {
  const { data: accounts, isLoading } = useAccounts();
  const account = accounts?.find((item) => item.slug === 'exchange-grain-loss');

  if (isLoading || !account) {
    return (
      <DashboardPageContent>
        {isLoading ? (
          <Spinner />
        ) : (
          <NonIdealState
            icon="error"
            title={intl
              .get('realized_gain_or_loss.account_unavailable')
              .d('Exchange Gain or Loss account unavailable')}
          />
        )}
      </DashboardPageContent>
    );
  }

  return (
    <GeneralLedgerProvider
      query={{ ...query, basis: 'accrual', accountsIds: [account.id] }}
    >
      {children}
    </GeneralLedgerProvider>
  );
}
