import type { MRT_Localization } from 'material-react-table'
import { MRT_Localization_EN } from 'material-react-table/locales/en'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

// MRT interpolates {column}; i18next uses {{column}} — pass MRT's placeholder through
const column = { column: '{column}' }

/** MRT strings from our i18n files (MRT ships no hi/mr locale). Untranslated keys fall back to English. */
export function useGridLocalization(): MRT_Localization {
  const { t, i18n } = useTranslation('grid')

  return useMemo(
    () => ({
      ...MRT_Localization_EN,
      language: i18n.language,
      actions: t('mrt.actions'),
      clearSelection: t('clearSelection'),
      clearSort: t('mrt.clearSort'),
      collapse: t('mrt.collapse'),
      columnActions: t('mrt.columnActions'),
      expand: t('mrt.expand'),
      hideAll: t('mrt.hideAll'),
      hideColumn: t('mrt.hideColumn', column),
      noRecordsToDisplay: t('mrt.noRecordsToDisplay'),
      noResultsFound: t('noResults'),
      of: t('pagination.of'),
      pin: t('mrt.pin'),
      pinToLeft: t('mrt.pinToLeft'),
      pinToRight: t('mrt.pinToRight'),
      resetOrder: t('mrt.resetOrder'),
      rowActions: t('mrt.rowActions'),
      rowsPerPage: t('pagination.rowsPerPage'),
      goToFirstPage: t('pagination.first'),
      goToLastPage: t('pagination.last'),
      goToNextPage: t('pagination.next'),
      goToPreviousPage: t('pagination.previous'),
      search: t('search'),
      select: t('mrt.select'),
      showAll: t('mrt.showAll'),
      showAllColumns: t('mrt.showAllColumns'),
      showHideColumns: t('mrt.showHideColumns'),
      sortByColumnAsc: t('mrt.sortByColumnAsc', column),
      sortByColumnDesc: t('mrt.sortByColumnDesc', column),
      sortedByColumnAsc: t('mrt.sortedByColumnAsc', column),
      sortedByColumnDesc: t('mrt.sortedByColumnDesc', column),
      toggleDensity: t('mrt.toggleDensity'),
      toggleSelectAll: t('mrt.toggleSelectAll'),
      toggleSelectRow: t('mrt.toggleSelectRow'),
      toggleVisibility: t('mrt.toggleVisibility'),
      unpin: t('mrt.unpin'),
      unpinAll: t('mrt.unpinAll'),
    }),
    [t, i18n.language],
  )
}
