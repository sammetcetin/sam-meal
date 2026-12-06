import { useTranslation } from 'react-i18next';
import { Placeholder } from '@/components/Placeholder';

export default function MarketScreen() {
  const { t } = useTranslation();
  return <Placeholder title={t('tabs.market')} text={t('placeholder.market')} />;
}
