import { t as tr, useLang } from '../i18n'
import { updateSettings, useSettings } from '../lib/settings'
import { ChoiceRow } from './ui'

/** Portret sau landscape: ecranul nu se rotește singur niciodată. Aceeași alegere la configurare, în Setări și pe ecranul principal. */
export function ScreenSideChoice() {
  useLang()
  return (
    <ChoiceRow
      label={tr('Orientarea ecranului')}
      hint={tr('Rămâne așa oricum miști telefonul. Dacă în suport imaginea iese cu susul în jos, alege „Landscape întors”. Clipurile se filmează la fel ca ecranul.')}
      value={useSettings().orientation}
      options={[
        { value: 'portrait' as const, label: tr('Portret') },
        { value: 'landscape' as const, label: tr('Landscape') },
        { value: 'flipped' as const, label: tr('Landscape întors') },
      ]}
      onChange={(orientation) => updateSettings((x) => ({ ...x, orientation }))}
    />
  )
}
