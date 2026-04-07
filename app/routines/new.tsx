import { useState } from 'react';

import { router } from 'expo-router';

import { Button, InputField, Screen } from '@/components/ui';
import { useGymRepository } from '@/hooks/useGymRepository';

export default function NewRoutineScreen() {
  const repository = useGymRepository();
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const createRoutine = async () => {
    if (!name.trim()) {
      return;
    }

    setSaving(true);
    const id = await repository.createRoutine({ name, notes });
    setSaving(false);
    router.replace(`/routines/${id}`);
  };

  return (
    <Screen title="New Routine" subtitle="Build a reusable training template and fine-tune the exercise order inside the detail view.">
      <InputField label="Routine name" value={name} onChangeText={setName} placeholder="Push Day A" />
      <InputField
        label="Notes"
        value={notes}
        onChangeText={setNotes}
        placeholder="Focus cues, tempo, or what this day is for."
        multiline
      />
      <Button label={saving ? 'Creating...' : 'Create routine'} onPress={createRoutine} disabled={saving || !name.trim()} />
      <Button label="Back" onPress={() => router.back()} variant="ghost" />
    </Screen>
  );
}
