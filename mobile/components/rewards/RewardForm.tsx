import { useIsFocused } from '@react-navigation/native';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  View,
} from 'react-native';

import { getFriendlyApiErrorMessage } from '@/api/error-messages';
import { ImageUploadField } from '@/components/ImageUploadField';
import { RewardTypePicker } from '@/components/rewards/RewardTypePicker';
import {
  AppText,
  Button,
  Card,
  ConfirmDialog,
  Input,
  useToast,
} from '@/components/ui';
import { APP_ICONS, Colors, Radius, Spacing } from '@/constants/theme';
import { ApiError } from '@/errors/ApiError';
import { useScreenBack } from '@/hooks/use-screen-back';
import {
  createRewardSchema,
  type CreateRewardInput,
} from '@/schemas/reward/create-reward.schema';
import type { RewardResponse } from '@/schemas/reward/reward-response.schema';
import {
  createReward,
  getRewardById,
  updateReward,
} from '@/services/rewardService';
import type { UploadImage } from '@/types/upload';
import {
  EMPTY_REWARD_FORM,
  buildRewardChanges,
  formToCreateInput,
  hasRewardFormChanges,
  rewardToFormValues,
  type RewardFormValues,
} from '@/utils/rewardForm';

interface RewardFormProps {
  familyId: string;
  reward?: RewardResponse;
  onCancel: () => void;
  onSaved: (reward: RewardResponse) => void;
}

const LIMIT_CONFLICT_MESSAGE =
  'O limite não pode ser menor que a quantidade já resgatada ou reservada.';

export function RewardForm({
  familyId,
  reward,
  onCancel,
  onSaved,
}: RewardFormProps) {
  const toast = useToast();
  const isEditing = Boolean(reward);
  const isFocused = useIsFocused();

  const [values, setValues] = useState<RewardFormValues>(() =>
    reward ? rewardToFormValues(reward) : { ...EMPTY_REWARD_FORM },
  );
  const [image, setImage] = useState<UploadImage | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pickingImage, setPickingImage] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [redeemedQuantity, setRedeemedQuantity] = useState(
    reward?.redeemedQuantity ?? 0,
  );
  const [discardDialogVisible, setDiscardDialogVisible] = useState(false);

  const savingRef = useRef(false);

  const hasChanges = reward
    ? hasRewardFormChanges(reward, values, image !== null, removeImage)
    : true;

  const limitBelowRedeemed =
    Boolean(reward) &&
    values.redemptionLimit.trim() !== '' &&
    /^\d+$/.test(values.redemptionLimit.trim()) &&
    Number(values.redemptionLimit) < redeemedQuantity;

  const canSave = !saving && !pickingImage && hasChanges && !limitBelowRedeemed;

  function changeField<K extends keyof RewardFormValues>(
    field: K,
    value: RewardFormValues[K],
  ) {
    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrorMessage(null);
  }

  function handleCancel() {
    if (savingRef.current || pickingImage) {
      return;
    }

    const hasDraft = reward
      ? hasChanges
      : JSON.stringify(values) !== JSON.stringify(EMPTY_REWARD_FORM) ||
        image !== null;

    if (!hasDraft) {
      onCancel();
      return;
    }

    setDiscardDialogVisible(true);
  }

  useScreenBack({
    enabled: isFocused,
    onBack: handleCancel,
    accessibilityLabel: 'Voltar do formulário de recompensa',
  });

  async function handleSave() {
    if (
      savingRef.current ||
      pickingImage ||
      !hasChanges ||
      !familyId
    ) {
      return;
    }

    setErrorMessage(null);

    let payload: CreateRewardInput;

    try {
      const input = formToCreateInput(values);
      const validation = createRewardSchema.safeParse(input);

      if (!validation.success) {
        setErrorMessage(
          validation.error.issues[0]?.message ??
            'Confira os campos informados.',
        );
        return;
      }

      payload = validation.data;

      if (
        reward &&
        payload.redemptionLimit != null &&
        payload.redemptionLimit < redeemedQuantity
      ) {
        setErrorMessage(LIMIT_CONFLICT_MESSAGE);
        return;
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Confira os campos informados.',
      );
      return;
    }

    savingRef.current = true;
    setSaving(true);

    let savedReward: RewardResponse;

    try {
      if (reward) {
        const changes = buildRewardChanges(reward, values, removeImage);
        savedReward = await updateReward(
          familyId,
          reward.id,
          changes,
          image ?? undefined,
        );
      } else {
        savedReward = await createReward(
          familyId,
          payload,
          image ?? undefined,
        );
      }
    } catch (error) {
      const apiError = ApiError.from(error);

      if (apiError.statusCode === 409 && reward) {
        setErrorMessage(LIMIT_CONFLICT_MESSAGE);

        try {
          const updated = await getRewardById(familyId, reward.id);
          setRedeemedQuantity(updated.redeemedQuantity);
        } catch {
          // Preserva os dados do formulário caso não seja possível atualizar.
        }
      } else {
        setErrorMessage(getFriendlyApiErrorMessage(error));
      }

      return;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }

    toast.success(
      isEditing
        ? 'Recompensa atualizada com sucesso!'
        : 'Recompensa criada com sucesso!',
    );

    onSaved(savedReward);
  }

  return (
    <>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.headerBlock}>
            <AppText variant="title">
              {isEditing ? 'Editar recompensa' : 'Nova recompensa'}
            </AppText>
            <AppText variant="body" color="textSecondary">
              {isEditing
                ? 'Atualize as informações da recompensa.'
                : 'Cadastre uma recompensa para motivar as crianças.'}
            </AppText>
          </View>

          <ImageUploadField
            image={image}
            existingImageUrl={reward?.imageUrl}
            removeExistingImage={removeImage}
            disabled={saving}
            onChange={setImage}
            onRemoveExistingImage={setRemoveImage}
            onPickingChange={setPickingImage}
            onRefreshExistingImage={
              reward
                ? async () => {
                    const updated = await getRewardById(familyId, reward.id);
                    return updated.imageUrl;
                  }
                : undefined
            }
          />

          <Input
            label="Nome *"
            value={values.name}
            onChangeText={(value) => changeField('name', value)}
            placeholder="Ex.: Noite de cinema em família"
            maxLength={100}
            editable={!saving}
            helperText={`${values.name.length}/100 caracteres`}
          />

          <Input
            label="Descrição (opcional)"
            value={values.description}
            onChangeText={(value) => changeField('description', value)}
            placeholder="Descreva a recompensa"
            maxLength={500}
            multiline
            editable={!saving}
            helperText={`${values.description.length}/500 caracteres`}
          />

          <RewardTypePicker
            value={values.type}
            onChange={(type) => changeField('type', type)}
            disabled={saving}
          />

          <Input
            label="Custo em pontos *"
            value={values.costPoints}
            onChangeText={(value) => changeField('costPoints', value)}
            keyboardType="number-pad"
            placeholder="Ex.: 100"
            icon={APP_ICONS.points}
            editable={!saving}
            helperText="Informe um número inteiro entre 1 e 100.000 pontos."
          />

          {isEditing ? (
            <Card variant="default" style={styles.quantityCard}>
              <AppText variant="label" color="textDark">
                Quantidade resgatada ou reservada
              </AppText>
              <AppText variant="pointsMedium" color="primary">
                {redeemedQuantity}
              </AppText>
              <AppText variant="caption" color="textGray">
                Esta quantidade é atualizada automaticamente pelo sistema.
              </AppText>
            </Card>
          ) : null}

          <View style={styles.limitField}>
            <Input
              label="Limite de resgates (opcional)"
              value={values.redemptionLimit}
              onChangeText={(value) => changeField('redemptionLimit', value)}
              keyboardType="number-pad"
              placeholder="Sem limite"
              editable={!saving}
              error={limitBelowRedeemed ? LIMIT_CONFLICT_MESSAGE : undefined}
              helperText="Deixe vazio para permitir resgates ilimitados."
            />

            {values.redemptionLimit ? (
              <Button
                title="Remover limite de resgates"
                variant="ghost"
                size="sm"
                disabled={saving}
                onPress={() => changeField('redemptionLimit', '')}
              />
            ) : null}
          </View>

          <Card variant="elevated" style={styles.activeCard}>
            <View style={styles.activeContent}>
              <AppText variant="bodySemiBold">Recompensa ativa</AppText>
              <AppText variant="caption" color="textGray">
                {values.active
                  ? 'Visível na loja das crianças.'
                  : 'Oculta da loja das crianças (sem excluir).'}
              </AppText>
            </View>

            <Switch
              value={values.active}
              onValueChange={(value) => changeField('active', value)}
              disabled={saving}
              trackColor={{
                false: Colors.border,
                true: Colors.primarySoft,
              }}
              thumbColor={values.active ? Colors.primary : Colors.surface}
            />
          </Card>

          {errorMessage ? (
            <View style={styles.errorBox}>
              <AppText variant="caption" color="danger">
                {errorMessage}
              </AppText>
            </View>
          ) : null}

          {isEditing && !hasChanges ? (
            <AppText
              variant="caption"
              color="textGray"
              style={styles.centerText}
            >
              Nenhuma alteração realizada.
            </AppText>
          ) : null}

          <View style={styles.actions}>
            <Button
              title={isEditing ? 'Salvar alterações' : 'Criar recompensa'}
              variant="primary"
              disabled={!canSave}
              loading={saving}
              haptic
              onPress={() => void handleSave()}
            />

            <Button
              title="Cancelar"
              variant="ghost"
              disabled={saving || pickingImage}
              onPress={handleCancel}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={discardDialogVisible}
        title="Descartar alterações?"
        message="As alterações não salvas serão perdidas."
        confirmLabel="Descartar"
        cancelLabel="Continuar editando"
        tone="danger"
        onCancel={() => setDiscardDialogVisible(false)}
        onConfirm={() => {
          setDiscardDialogVisible(false);
          onCancel();
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.md,
  },
  headerBlock: {
    gap: Spacing.xxs,
  },
  quantityCard: {
    gap: Spacing.xxs,
  },
  limitField: {
    gap: Spacing.xxs,
  },
  activeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  activeContent: {
    flex: 1,
    gap: Spacing.xxs,
  },
  errorBox: {
    backgroundColor: Colors.dangerSoft,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    padding: Spacing.md,
  },
  centerText: {
    textAlign: 'center',
  },
  actions: {
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
});
