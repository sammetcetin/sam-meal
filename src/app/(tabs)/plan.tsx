import { useTranslation } from 'react-i18next';
import { Placeholder } from '@/components/Placeholder';

export default function PlanScreen() {
  const { t } = useTranslation();
  return <Placeholder title={t('tabs.plan')} text={t('placeholder.plan')} />;
}
