import { translations, type TranslationKey } from '../i18n/translations'
import { useAppContext } from '../contexts/AppContext'

export function useTranslation() {
  const { preferences } = useAppContext()
  return (key: TranslationKey) => translations[preferences.locale][key]
}
