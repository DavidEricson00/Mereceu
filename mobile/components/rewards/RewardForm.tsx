import { useRef, useState } from 'react';
import { useIsFocused } from '@react-navigation/native';

import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ImageUploadField } from '@/components/ImageUploadField';
import { RewardTypePicker } from '@/components/rewards/RewardTypePicker';

import { Colors } from '@/constants/colors';
import { ApiError } from '@/errors/ApiError';
import { useScreenBack } from '@/hooks/use-screen-back';

import {
  createRewardSchema,
  type CreateRewardInput,
} from '@/schemas/reward/create-reward.schema';

import type {
  RewardResponse,
} from '@/schemas/reward/reward-response.schema';

import {
  createReward,
  updateReward,
  getRewardById,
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
  const isEditing = Boolean(reward);
  const isFocused = useIsFocused();

  const [values, setValues] =
    useState<RewardFormValues>(() =>
      reward
        ? rewardToFormValues(reward)
        : { ...EMPTY_REWARD_FORM },
    );

  const [image, setImage] =
    useState<UploadImage | null>(null);

  const [removeImage, setRemoveImage] =
    useState(false);

  const [saving, setSaving] = useState(false);

  const [pickingImage, setPickingImage] =
    useState(false);

  const [errorMessage, setErrorMessage] =
    useState<string | null>(null);

  const [redeemedQuantity, setRedeemedQuantity] =
    useState(reward?.redeemedQuantity ?? 0);

  const savingRef = useRef(false);

  const hasChanges = reward
    ? hasRewardFormChanges(
        reward,
        values,
        image !== null,
        removeImage,
      )
    : true;

  const limitBelowRedeemed =
    Boolean(reward) &&
    values.redemptionLimit.trim() !== '' &&
    /^\d+$/.test(values.redemptionLimit.trim()) &&
    Number(values.redemptionLimit) < redeemedQuantity;

  const canSave =
    !saving &&
    !pickingImage &&
    hasChanges &&
    !limitBelowRedeemed;

  function changeField<
    K extends keyof RewardFormValues,
  >(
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
      : JSON.stringify(values) !==
          JSON.stringify(EMPTY_REWARD_FORM) ||
        image !== null;

    if (!hasDraft) {
      onCancel();
      return;
    }

    Alert.alert(
      'Descartar alterações?',
      'As alterações não salvas serão perdidas.',
      [
        {
          text: 'Continuar editando',
          style: 'cancel',
        },
        {
          text: 'Descartar',
          style: 'destructive',
          onPress: onCancel,
        },
      ],
    );
  }

  useScreenBack({
    enabled: isFocused,
    onBack: handleCancel,
    accessibilityLabel:
      'Voltar do formulário de recompensa',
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

      const validation =
        createRewardSchema.safeParse(input);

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
        const changes = buildRewardChanges(
          reward,
          values,
          removeImage,
        );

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
          const updated = await getRewardById(
            familyId,
            reward.id,
          );

          setRedeemedQuantity(
            updated.redeemedQuantity,
          );
        } catch {
          // Preserva os dados do formulário caso
          // não seja possível atualizar a quantidade.
        }
      } else {
        setErrorMessage(apiError.displayMessage);
      }

      return;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }

    Alert.alert(
      'Sucesso',
      isEditing
        ? 'Recompensa atualizada com sucesso.'
        : 'Recompensa criada com sucesso.',
    );

    onSaved(savedReward);
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={
        Platform.OS === 'ios'
          ? 'padding'
          : undefined
      }
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.heading}>
          {isEditing
            ? 'Editar recompensa'
            : 'Nova recompensa'}
        </Text>

        <Text style={styles.subtitle}>
          {isEditing
            ? 'Atualize as informações da recompensa.'
            : 'Cadastre uma recompensa para a sua família.'}
        </Text>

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
                  const updated =
                    await getRewardById(
                      familyId,
                      reward.id,
                    );

                  return updated.imageUrl;
                }
              : undefined
          }
        />

        <View style={styles.field}>
          <Text style={styles.label}>
            Nome *
          </Text>

          <TextInput
            style={styles.input}
            value={values.name}
            onChangeText={(value) =>
              changeField('name', value)
            }
            placeholder="Ex.: Brinquedo novo"
            placeholderTextColor={Colors.textGray}
            maxLength={100}
            editable={!saving}
          />

          <Text style={styles.counter}>
            {values.name.length}/100
          </Text>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>
            Descrição (opcional)
          </Text>

          <TextInput
            style={[
              styles.input,
              styles.multiline,
            ]}
            value={values.description}
            onChangeText={(value) =>
              changeField('description', value)
            }
            placeholder="Descreva a recompensa"
            placeholderTextColor={Colors.textGray}
            maxLength={500}
            multiline
            textAlignVertical="top"
            editable={!saving}
          />

          <Text style={styles.counter}>
            {values.description.length}/500
          </Text>
        </View>

        <RewardTypePicker
          value={values.type}
          onChange={(type) =>
            changeField('type', type)
          }
          disabled={saving}
        />

        <View style={styles.field}>
          <Text style={styles.label}>
            Custo em pontos *
          </Text>

          <TextInput
            style={styles.input}
            value={values.costPoints}
            onChangeText={(value) =>
              changeField('costPoints', value)
            }
            keyboardType="number-pad"
            placeholder="Ex.: 100"
            placeholderTextColor={Colors.textGray}
            editable={!saving}
          />

          <Text style={styles.hint}>
            Informe um número inteiro entre
            1 e 100.000 pontos.
          </Text>
        </View>

        {isEditing && (
          <View style={styles.quantityCard}>
            <Text style={styles.label}>
              Quantidade resgatada ou reservada
            </Text>

            <Text style={styles.quantity}>
              {redeemedQuantity}
            </Text>

            <Text style={styles.hint}>
              Esta quantidade é atualizada pelo
              sistema e não pode ser editada.
            </Text>
          </View>
        )}

        <View style={styles.field}>
          <Text style={styles.label}>
            Limite de resgates (opcional)
          </Text>

          <TextInput
            style={[
              styles.input,
              limitBelowRedeemed &&
                styles.invalidInput,
            ]}
            value={values.redemptionLimit}
            onChangeText={(value) =>
              changeField(
                'redemptionLimit',
                value,
              )
            }
            keyboardType="number-pad"
            placeholder="Sem limite"
            placeholderTextColor={Colors.textGray}
            editable={!saving}
          />

          {Boolean(values.redemptionLimit) && (
            <Pressable
              onPress={() =>
                changeField(
                  'redemptionLimit',
                  '',
                )
              }
              disabled={saving}
            >
              <Text style={styles.link}>
                Remover limite de resgates
              </Text>
            </Pressable>
          )}

          <Text style={styles.hint}>
            Deixe vazio para permitir resgates
            ilimitados.
          </Text>

          {limitBelowRedeemed && (
            <Text style={styles.errorText}>
              {LIMIT_CONFLICT_MESSAGE}
            </Text>
          )}
        </View>

        <View style={styles.activeCard}>
          <View style={styles.activeContent}>
            <Text style={styles.label}>
              Recompensa ativa
            </Text>

            <Text style={styles.hint}>
              {values.active
                ? 'Visível na loja das crianças.'
                : 'Oculta da loja das crianças.'}
            </Text>

            <Text style={styles.hint}>
              Desativar não exclui a recompensa.
            </Text>
          </View>

          <Switch
            value={values.active}
            onValueChange={(value) =>
              changeField('active', value)
            }
            disabled={saving}
            trackColor={{
              false: Colors.border,
              true: '#A9C7FF',
            }}
            thumbColor={
              values.active
                ? Colors.primary
                : '#FFFFFF'
            }
          />
        </View>

        {errorMessage && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              {errorMessage}
            </Text>
          </View>
        )}

        {isEditing && !hasChanges && (
          <Text style={styles.hint}>
            Nenhuma alteração realizada.
          </Text>
        )}

        <Pressable
          style={[
            styles.primaryButton,
            !canSave && styles.disabledButton,
          ]}
          disabled={!canSave}
          onPress={() => void handleSave()}
          accessibilityRole="button"
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>
              {isEditing
                ? 'Salvar alterações'
                : 'Criar recompensa'}
            </Text>
          )}
        </Pressable>

        <Pressable
          style={styles.cancelButton}
          onPress={handleCancel}
          disabled={saving || pickingImage}
          accessibilityRole="button"
        >
          <Text style={styles.cancelText}>
            Cancelar
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 24,
    paddingBottom: 48,
    gap: 20,
  },
  heading: {
    color: Colors.textDark,
    fontSize: 25,
    fontWeight: '700',
  },
  subtitle: {
    color: Colors.textGray,
    fontSize: 14,
    marginTop: -12,
  },
  field: {
    gap: 8,
  },
  label: {
    color: Colors.textDark,
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: Colors.textDark,
    fontSize: 15,
  },
  invalidInput: {
    borderColor: '#B42318',
  },
  multiline: {
    minHeight: 110,
  },
  counter: {
    textAlign: 'right',
    fontSize: 12,
    color: Colors.textGray,
  },
  hint: {
    color: Colors.textGray,
    fontSize: 12,
    lineHeight: 18,
  },
  link: {
    color: Colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  quantityCard: {
    backgroundColor: '#FFFFFF',
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
  quantity: {
    color: Colors.primary,
    fontSize: 26,
    fontWeight: '700',
  },
  activeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 12,
  },
  activeContent: {
    flex: 1,
    gap: 5,
  },
  errorBox: {
    backgroundColor: '#FFF1F0',
    borderRadius: 12,
    padding: 14,
  },
  errorText: {
    color: '#B42318',
    fontSize: 14,
    lineHeight: 20,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 28,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.5,
  },
  cancelButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelText: {
    color: Colors.textGray,
    fontSize: 15,
    fontWeight: '600',
  },
});