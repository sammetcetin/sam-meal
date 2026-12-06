import { useTranslation } from 'react-i18next';
import { Placeholder } from '@/components/Placeholder';

export default function CaloriesScreen() {
  const { t } = useTranslation();
  return <Placeholder title={t('tabs.calories')} text={t('placeholder.calories')} />;
}
