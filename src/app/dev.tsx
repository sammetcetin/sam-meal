import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Armchair, Footprints, Trophy } from 'lucide-react-native';
import { Button, Chip, OptionCard, ProgressDots, Screen, Stepper } from '@/components';
import { colors, font, spacing } from '@/theme';

/** Geliştirici vitrini: ortak bileşenleri tek yerde görmek için. */
export default function Dev() {
  const router = useRouter();
  const [step, setStep] = useState(4);
  const [activity, setActivity] = useState<string | null>('sit');
  const [chips, setChips] = useState<string[]>(['Akdeniz usulü']);
  const [kids, setKids] = useState(1);

  const toggleChip = (c: string) =>
    setChips((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));

  return (
    <Screen footer={<Button title="Geri dön" onPress={() => router.back()} />}>
      <Text style={font.title}>Bileşen vitrini</Text>

      <Section title="ProgressDots">
        <ProgressDots current={step} total={18} />
        <View style={styles.row}>
          <Button variant="secondary" title="−" onPress={() => setStep((s) => Math.max(1, s - 1))} style={styles.small} />
          <Button variant="secondary" title="+" onPress={() => setStep((s) => Math.min(18, s + 1))} style={styles.small} />
        </View>
      </Section>

      <Section title="OptionCard">
        {[
          { id: 'sit', title: 'Çoğunlukla oturuyorum', desc: 'Masa başı, pek egzersiz yok', Icon: Armchair },
          { id: 'light', title: 'Biraz hareket ediyorum', desc: 'Haftada 1–2 antrenman', Icon: Footprints },
          { id: 'athlete', title: 'Yoğun spor yapıyorum', desc: 'Her gün antrenman', Icon: Trophy },
        ].map(({ id, title, desc, Icon }) => (
          <OptionCard
            key={id}
            title={title}
            description={desc}
            icon={<Icon size={22} color={colors.primaryDark} />}
            selected={activity === id}
            onPress={() => setActivity(id)}
          />
        ))}
      </Section>

      <Section title="Chip">
        <View style={styles.wrap}>
          {['Asya usulü', 'Akdeniz usulü', 'Ev yemeği', 'Acılı', 'Hızlı ve kolay'].map((c) => (
            <Chip key={c} label={c} selected={chips.includes(c)} onPress={() => toggleChip(c)} />
          ))}
          <Chip label="Ispanak, taze" emoji="🥬" />
        </View>
      </Section>

      <Section title="Stepper">
        <Stepper label="2–5 yaş çocuk" value={kids} onChange={setKids} />
      </Section>

      <Section title="Button">
        <Button title="Devam et" />
        <Button title="Devam et (pasif)" disabled />
        <Button variant="secondary" title="İkincil" />
      </Section>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md, marginTop: spacing.md },
  sectionTitle: { ...font.caption, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  row: { flexDirection: 'row', gap: spacing.md },
  small: { flex: 1, minHeight: 44 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
