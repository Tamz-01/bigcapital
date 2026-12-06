import { Callout, Intent } from '@blueprintjs/core';
import React from 'react';
import intl from 'react-intl-universal';
import { GeneralLedgerBody } from '../GeneralLedger/GeneralLedgerBody';
import { useGeneralLedgerContext } from '../GeneralLedger/GeneralLedgerProvider';

export function RealizedGainOrLossTable() {
  const { isError } = useGeneralLedgerContext();

  if (isError) {
    return (
      <Callout intent={Intent.DANGER}>
        {intl
          .get('realized_gain_or_loss.load_failed')
          .d('Could not load the exchange gain or loss report.')}
      </Callout>
    );
  }
  return (
    <GeneralLedgerBody sheetType={intl.get('realized_gain_or_loss.label')} />
  );
}
