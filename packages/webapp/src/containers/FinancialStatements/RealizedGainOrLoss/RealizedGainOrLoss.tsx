import moment from 'moment';
import React from 'react';
import { useGeneralLedgerQuery } from '../GeneralLedger/common';
import { GeneralLedgerSheetLoadingBar } from '../GeneralLedger/components';
import { GeneralLedgerPdfDialog } from '../GeneralLedger/dialogs/GeneralLedgerPdfDialog';
import { TransactionDetailDrawers } from '../TransactionDetailDrawers';
import { RealizedGainOrLossActionsBar } from './RealizedGainOrLossActionsBar';
import { RealizedGainOrLossHeader } from './RealizedGainOrLossHeader';
import { RealizedGainOrLossProvider } from './RealizedGainOrLossProvider';
import { RealizedGainOrLossTable } from './RealizedGainOrLossTable';
import { withRealizedGainOrLossActions } from './withRealizedGainOrLossActions';
import type { WithRealizedGainOrLossActionsProps } from './withRealizedGainOrLossActions';
import { FinancialStatement, DashboardPageContent } from '@/components';
import { DialogsName } from '@/constants/dialogs';

type RealizedGainOrLossProps = Pick<
  WithRealizedGainOrLossActionsProps,
  'toggleRealizedGainOrLossFilterDrawer'
>;

function RealizedGainOrLossContent({
  toggleRealizedGainOrLossFilterDrawer,
}: RealizedGainOrLossProps) {
  const { query, setLocationQuery } = useGeneralLedgerQuery();

  const handleFilterSubmit = (filter: Record<string, unknown>) => {
    setLocationQuery({
      ...filter,
      fromDate: moment(filter.fromDate as Date).format('YYYY-MM-DD'),
      toDate: moment(filter.toDate as Date).format('YYYY-MM-DD'),
    });
  };

  React.useEffect(
    () => () => {
      toggleRealizedGainOrLossFilterDrawer(false);
    },
    [toggleRealizedGainOrLossFilterDrawer],
  );

  return (
    <RealizedGainOrLossProvider query={query}>
      <RealizedGainOrLossActionsBar />

      <DashboardPageContent>
        <FinancialStatement>
          <RealizedGainOrLossHeader
            pageFilter={query}
            onSubmitFilter={handleFilterSubmit}
          />
          <GeneralLedgerSheetLoadingBar />
          <RealizedGainOrLossTable />
        </FinancialStatement>
      </DashboardPageContent>

      <GeneralLedgerPdfDialog
        dialogName={DialogsName.GeneralLedgerPdfPreview}
      />
      <TransactionDetailDrawers />
    </RealizedGainOrLossProvider>
  );
}

export const RealizedGainOrLoss = withRealizedGainOrLossActions(
  RealizedGainOrLossContent,
);
