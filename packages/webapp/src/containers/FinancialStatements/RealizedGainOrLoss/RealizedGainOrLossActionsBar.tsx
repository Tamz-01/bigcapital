import {
  NavbarGroup,
  NavbarDivider,
  Button,
  Classes,
  Popover,
  PopoverInteractionKind,
} from '@blueprintjs/core';
import classNames from 'classnames';
import * as FF from 'fp-ts/function';
import React from 'react';
import { GeneralLedgerSheetExportMenu } from '../GeneralLedger/components';
import { useGeneralLedgerContext } from '../GeneralLedger/GeneralLedgerProvider';
import { withRealizedGainOrLoss } from './withRealizedGainOrLoss';
import { withRealizedGainOrLossActions } from './withRealizedGainOrLossActions';
import type { WithRealizedGainOrLossActionsProps } from './withRealizedGainOrLossActions';
import { DashboardActionsBar, FormattedMessage as T, Icon } from '@/components';
import { DialogsName } from '@/constants/dialogs';
import { withDialogActions } from '@/containers/Dialog/withDialogActions';
import type { WithDialogActionsProps } from '@/containers/Dialog/withDialogActions';

type RealizedGainOrLossActionsBarProps = {
  isFilterDrawerOpen: boolean;
} & Pick<
  WithRealizedGainOrLossActionsProps,
  'toggleRealizedGainOrLossFilterDrawer'
> &
  WithDialogActionsProps;

function RealizedGainOrLossActionsBarInner({
  isFilterDrawerOpen,
  toggleRealizedGainOrLossFilterDrawer,
  openDialog,
}: RealizedGainOrLossActionsBarProps) {
  const { sheetRefresh } = useGeneralLedgerContext();

  return (
    <DashboardActionsBar>
      <NavbarGroup>
        <Button
          className={classNames(Classes.MINIMAL, 'button--gray-highlight')}
          text={<T id="recalc_report" />}
          onClick={() => sheetRefresh()}
          icon={<Icon icon="refresh-16" iconSize={16} />}
        />
        <NavbarDivider />
        <Button
          className={classNames(Classes.MINIMAL, 'button--table-views')}
          icon={<Icon icon="cog-16" iconSize={16} />}
          text={
            <T
              id={isFilterDrawerOpen ? 'hide_customizer' : 'customize_report'}
            />
          }
          onClick={() => toggleRealizedGainOrLossFilterDrawer()}
          active={isFilterDrawerOpen}
        />
        <NavbarDivider />
        <Button
          className={Classes.MINIMAL}
          icon={<Icon icon="print-16" iconSize={16} />}
          text={<T id="print" />}
          onClick={() => openDialog(DialogsName.GeneralLedgerPdfPreview)}
        />
        <Popover
          content={<GeneralLedgerSheetExportMenu />}
          interactionKind={PopoverInteractionKind.CLICK}
        >
          <Button
            className={Classes.MINIMAL}
            icon={<Icon icon="file-export-16" iconSize={16} />}
            text={<T id="export" />}
          />
        </Popover>
      </NavbarGroup>
    </DashboardActionsBar>
  );
}

export const RealizedGainOrLossActionsBar = FF.pipe(
  RealizedGainOrLossActionsBarInner,
  withDialogActions,
  withRealizedGainOrLossActions,
  withRealizedGainOrLoss(({ realizedGainOrLossDrawerFilter }) => ({
    isFilterDrawerOpen: realizedGainOrLossDrawerFilter,
  })),
);
