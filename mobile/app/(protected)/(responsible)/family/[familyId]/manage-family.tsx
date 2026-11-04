import { router, useGlobalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import ScreenScrollView from '@/components/Screen';
import { Colors } from '@/constants/colors';
import { useResponsibleSession } from '@/hooks/use-responsible-session';
import type { FamilyDetailsResponse } from '@/schemas/family/family-management.schema';
import {
  addFamilyChild,
  deleteFamily,
  getFamilyById,
  regenerateFamilyInviteCode,
  removeFamilyChild,
  removeFamilyResponsible,
  updateFamily,
  updateFamilyResponsibleRole,
} from '@/services/familyService';

export default function ManageFamilyScreen() {
  const { familyId } = useGlobalSearchParams<{ familyId: string }>();
  const { session } = useResponsibleSession();

  const [family, setFamily] = useState<FamilyDetailsResponse | null>(null);
  const [name, setName] = useState('');
  const [childUsername, setChildUsername] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isRegeneratingCode, setIsRegeneratingCode] = useState(false);
  const [isAddingChild, setIsAddingChild] = useState(false);
  const [isDeletingFamily, setIsDeletingFamily] = useState(false);

  const [removingChildId, setRemovingChildId] = useState<string | null>(
    null,
  );

  const [updatingResponsibleId, setUpdatingResponsibleId] = useState<
    string | null
  >(null);

  const [removingResponsibleId, setRemovingResponsibleId] = useState<
    string | null
  >(null);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!familyId) {
      setErrorMessage('Família inválida.');
      setIsLoading(false);
      return;
    }

    loadFamily();
  }, [familyId]);

  async function loadFamily() {
    try {
      setIsLoading(true);
      setErrorMessage(null);

      const result = await getFamilyById(familyId);

      setFamily(result);
      setName(result.name);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Não foi possível carregar a família.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleUpdateName() {
    const trimmedName = name.trim();

    if (!trimmedName) {
      Alert.alert('Atenção', 'Informe o nome da família.');
      return;
    }

    if (!family) {
      return;
    }

    if (trimmedName === family.name) {
      Alert.alert(
        'Atenção',
        'O nome da família não foi alterado.',
      );
      return;
    }

    try {
      setIsSaving(true);

      await updateFamily(familyId, {
        name: trimmedName,
      });

      setFamily((current) =>
        current
          ? {
              ...current,
              name: trimmedName,
            }
          : current,
      );

      setName(trimmedName);

      Alert.alert('Sucesso', 'Nome da família atualizado.');
    } catch (error) {
      Alert.alert(
        'Erro',
        error instanceof Error
          ? error.message
          : 'Não foi possível atualizar a família.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  function handleRegenerateInviteCode() {
    Alert.alert(
      'Regenerar código de convite',
      'O código atual deixará de funcionar. Deseja gerar um novo código?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Regenerar',
          style: 'destructive',
          onPress: regenerateInviteCode,
        },
      ],
    );
  }

  async function regenerateInviteCode() {
    try {
      setIsRegeneratingCode(true);

      const result = await regenerateFamilyInviteCode(familyId);

      setFamily((current) =>
        current && 'inviteCode' in current
          ? {
              ...current,
              inviteCode: result.inviteCode,
            }
          : current,
      );

      Alert.alert(
        'Código atualizado',
        'Um novo código de convite foi gerado. O código anterior não é mais válido.',
      );
    } catch (error) {
      Alert.alert(
        'Erro',
        error instanceof Error
          ? error.message
          : 'Não foi possível regenerar o código de convite.',
      );
    } finally {
      setIsRegeneratingCode(false);
    }
  }

  async function handleAddChild() {
    const username = childUsername.trim();

    if (!username) {
      Alert.alert(
        'Atenção',
        'Informe o username da criança.',
      );
      return;
    }

    try {
      setIsAddingChild(true);

      const addedChild = await addFamilyChild(familyId, {
        username,
      });

      setFamily((current) =>
        current
          ? {
              ...current,
              children: [...current.children, addedChild],
            }
          : current,
      );

      setChildUsername('');

      Alert.alert(
        'Sucesso',
        'Criança adicionada à família.',
      );
    } catch (error) {
      Alert.alert(
        'Erro',
        error instanceof Error
          ? error.message
          : 'Não foi possível adicionar a criança.',
      );
    } finally {
      setIsAddingChild(false);
    }
  }

  function handleRemoveChild(
    childId: string,
    childName: string,
  ) {
    Alert.alert(
      'Remover criança',
      `Deseja remover ${childName} desta família? A conta da criança não será excluída.`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: () => removeChild(childId),
        },
      ],
    );
  }

  async function removeChild(childId: string) {
    try {
      setRemovingChildId(childId);

      await removeFamilyChild(familyId, childId);

      setFamily((current) =>
        current
          ? {
              ...current,
              children: current.children.filter(
                (item) => item.childId !== childId,
              ),
            }
          : current,
      );

      Alert.alert(
        'Sucesso',
        'Criança removida da família.',
      );
    } catch (error) {
      Alert.alert(
        'Erro',
        error instanceof Error
          ? error.message
          : 'Não foi possível remover a criança.',
      );
    } finally {
      setRemovingChildId(null);
    }
  }

  function handleChangeResponsibleRole(
    responsibleId: string,
    responsibleName: string,
    currentRole: 'ADMINISTRADOR' | 'RESPONSAVEL',
  ) {
    if (!family) {
      return;
    }

    const adminCount = family.responsibles.filter(
      (item) => item.role === 'ADMINISTRADOR',
    ).length;

    if (
      currentRole === 'ADMINISTRADOR' &&
      adminCount === 1
    ) {
      Alert.alert(
        'Ação não permitida',
        'A família precisa possuir pelo menos um administrador.',
      );
      return;
    }

    const newRole =
      currentRole === 'ADMINISTRADOR'
        ? 'RESPONSAVEL'
        : 'ADMINISTRADOR';

    const action =
      newRole === 'ADMINISTRADOR'
        ? 'promover para administrador'
        : 'rebaixar para responsável';

    Alert.alert(
      'Alterar função',
      `Deseja ${action} ${responsibleName}?`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Confirmar',
          onPress: () =>
            changeResponsibleRole(
              responsibleId,
              newRole,
            ),
        },
      ],
    );
  }

  async function changeResponsibleRole(
    responsibleId: string,
    newRole: 'ADMINISTRADOR' | 'RESPONSAVEL',
  ) {
    try {
      setUpdatingResponsibleId(responsibleId);

      await updateFamilyResponsibleRole(
        familyId,
        responsibleId,
        {
          newRole,
        },
      );

      setFamily((current) =>
        current
          ? {
              ...current,
              responsibles: current.responsibles.map(
                (item) =>
                  item.responsibleId === responsibleId
                    ? {
                        ...item,
                        role: newRole,
                      }
                    : item,
              ),
            }
          : current,
      );

      Alert.alert(
        'Sucesso',
        newRole === 'ADMINISTRADOR'
          ? 'Responsável promovido para administrador.'
          : 'Administrador rebaixado para responsável.',
      );
    } catch (error) {
      Alert.alert(
        'Erro',
        error instanceof Error
          ? error.message
          : 'Não foi possível alterar a função do responsável.',
      );
    } finally {
      setUpdatingResponsibleId(null);
    }
  }

  function handleRemoveResponsible(
    responsibleId: string,
    responsibleName: string,
    role: 'ADMINISTRADOR' | 'RESPONSAVEL',
  ) {
    if (!family) {
      return;
    }

    const adminCount = family.responsibles.filter(
      (item) => item.role === 'ADMINISTRADOR',
    ).length;

    if (
      role === 'ADMINISTRADOR' &&
      adminCount === 1
    ) {
      Alert.alert(
        'Ação não permitida',
        'O único administrador da família não pode ser removido.',
      );
      return;
    }

    Alert.alert(
      'Remover responsável',
      `Deseja remover ${responsibleName} desta família? A conta do responsável não será excluída.`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Remover',
          style: 'destructive',
          onPress: () =>
            removeResponsible(responsibleId),
        },
      ],
    );
  }

  async function removeResponsible(
    responsibleId: string,
  ) {
    try {
      setRemovingResponsibleId(responsibleId);

      await removeFamilyResponsible(
        familyId,
        responsibleId,
      );

      setFamily((current) =>
        current
          ? {
              ...current,
              responsibles:
                current.responsibles.filter(
                  (item) =>
                    item.responsibleId !==
                    responsibleId,
                ),
            }
          : current,
      );

      Alert.alert(
        'Sucesso',
        'Responsável removido da família.',
      );
    } catch (error) {
      Alert.alert(
        'Erro',
        error instanceof Error
          ? error.message
          : 'Não foi possível remover o responsável.',
      );
    } finally {
      setRemovingResponsibleId(null);
    }
  }

  function handleDeleteFamily() {
    Alert.alert(
      'Excluir família',
      'Deseja realmente excluir esta família? Todos os membros serão removidos da família, mas suas contas não serão excluídas. Esta ação não pode ser desfeita.',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: confirmDeleteFamily,
        },
      ],
    );
  }

  async function confirmDeleteFamily() {
    try {
      setIsDeletingFamily(true);

      await deleteFamily(familyId);

      router.replace(
        '/(protected)/(responsible)/(main)/home',
      );
    } catch (error) {
      Alert.alert(
        'Erro',
        error instanceof Error
          ? error.message
          : 'Não foi possível excluir a família.',
      );

      setIsDeletingFamily(false);
    }
  }

  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator
          size="large"
          color={Colors.primary}
        />
      </View>
    );
  }

  if (errorMessage || !family) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>
          {errorMessage ??
            'Não foi possível carregar a família.'}
        </Text>
      </View>
    );
  }

  const adminCount = family.responsibles.filter(
    (item) => item.role === 'ADMINISTRADOR',
  ).length;

  return (
    <ScreenScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
    >
      <Text style={styles.title}>
        Gerenciar família
      </Text>

      <Text style={styles.sectionTitle}>
        Nome da família
      </Text>

      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="Nome da família"
        editable={!isSaving}
      />

      <TouchableOpacity
        style={[
          styles.primaryButton,
          isSaving && styles.disabledButton,
        ]}
        onPress={handleUpdateName}
        disabled={isSaving}
      >
        {isSaving ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.primaryButtonText}>
            Salvar nome
          </Text>
        )}
      </TouchableOpacity>

      {'inviteCode' in family && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Código de convite
          </Text>

          <View style={styles.inviteCard}>
            <Text style={styles.inviteCode}>
              {family.inviteCode}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.secondaryButton,
              isRegeneratingCode &&
                styles.disabledButton,
            ]}
            onPress={handleRegenerateInviteCode}
            disabled={isRegeneratingCode}
          >
            {isRegeneratingCode ? (
              <ActivityIndicator
                color={Colors.primary}
              />
            ) : (
              <Text
                style={styles.secondaryButtonText}
              >
                Gerar novo código
              </Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Adicionar criança
        </Text>

        <Text style={styles.helperText}>
          Informe o username de uma criança que já
          possui uma conta.
        </Text>

        <TextInput
          style={styles.input}
          value={childUsername}
          onChangeText={setChildUsername}
          placeholder="Username da criança"
          autoCapitalize="none"
          autoCorrect={false}
          editable={!isAddingChild}
        />

        <TouchableOpacity
          style={[
            styles.primaryButton,
            isAddingChild &&
              styles.disabledButton,
          ]}
          onPress={handleAddChild}
          disabled={isAddingChild}
        >
          {isAddingChild ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>
              Adicionar criança
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Crianças da família
        </Text>

        {family.children.length === 0 ? (
          <Text style={styles.emptyText}>
            Nenhuma criança vinculada à família.
          </Text>
        ) : (
          family.children.map((item) => {
            const isRemoving =
              removingChildId === item.childId;

            return (
              <View
                key={item.id}
                style={styles.memberCard}
              >
                <View style={styles.memberContent}>
                  <Text style={styles.memberName}>
                    {item.child.name}
                  </Text>

                  <Text style={styles.memberInfo}>
                    @{item.child.username}
                  </Text>

                  <Text style={styles.points}>
                    {item.points} pontos
                  </Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.removeButton,
                    isRemoving &&
                      styles.disabledButton,
                  ]}
                  onPress={() =>
                    handleRemoveChild(
                      item.childId,
                      item.child.name,
                    )
                  }
                  disabled={isRemoving}
                >
                  {isRemoving ? (
                    <ActivityIndicator size="small" />
                  ) : (
                    <Text
                      style={styles.removeButtonText}
                    >
                      Remover
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Responsáveis da família
        </Text>

        {family.responsibles.length === 0 ? (
          <Text style={styles.emptyText}>
            Nenhum responsável encontrado.
          </Text>
        ) : (
          family.responsibles.map((item) => {
            const isUpdating =
              updatingResponsibleId ===
              item.responsibleId;

            const isRemoving =
              removingResponsibleId ===
              item.responsibleId;

            const isLastAdmin =
              item.role === 'ADMINISTRADOR' &&
              adminCount === 1;

            const isCurrentUser =
              item.responsibleId ===
              session.user.id;

            return (
              <View
                key={item.id}
                style={styles.responsibleCard}
              >
                <Text style={styles.memberName}>
                  {item.responsible.name}
                  {isCurrentUser ? ' (você)' : ''}
                </Text>

                <Text style={styles.memberInfo}>
                  {item.role === 'ADMINISTRADOR'
                    ? 'Administrador'
                    : 'Responsável'}
                </Text>

                {isLastAdmin && (
                  <Text style={styles.warningText}>
                    A família precisa manter pelo
                    menos um administrador.
                  </Text>
                )}

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={[
                      styles.roleButton,
                      (isUpdating ||
                        isLastAdmin) &&
                        styles.disabledButton,
                    ]}
                    onPress={() =>
                      handleChangeResponsibleRole(
                        item.responsibleId,
                        item.responsible.name,
                        item.role,
                      )
                    }
                    disabled={
                      isUpdating || isLastAdmin
                    }
                  >
                    {isUpdating ? (
                      <ActivityIndicator
                        size="small"
                        color={Colors.primary}
                      />
                    ) : (
                      <Text
                        style={
                          styles.roleButtonText
                        }
                      >
                        {item.role ===
                        'ADMINISTRADOR'
                          ? 'Rebaixar'
                          : 'Promover'}
                      </Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.removeResponsibleButton,
                      (isRemoving ||
                        isLastAdmin ||
                        isCurrentUser) &&
                        styles.disabledButton,
                    ]}
                    onPress={() =>
                      handleRemoveResponsible(
                        item.responsibleId,
                        item.responsible.name,
                        item.role,
                      )
                    }
                    disabled={
                      isRemoving ||
                      isLastAdmin ||
                      isCurrentUser
                    }
                  >
                    {isRemoving ? (
                      <ActivityIndicator size="small" />
                    ) : (
                      <Text
                        style={
                          styles.removeResponsibleButtonText
                        }
                      >
                        Remover
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </View>

      <View style={styles.dangerSection}>
        <Text style={styles.dangerTitle}>
          Excluir família
        </Text>

        <Text style={styles.dangerDescription}>
          A família e todos os seus vínculos serão
          removidos. As contas dos membros não serão
          excluídas.
        </Text>

        <TouchableOpacity
          style={[
            styles.deleteFamilyButton,
            isDeletingFamily &&
              styles.disabledButton,
          ]}
          onPress={handleDeleteFamily}
          disabled={isDeletingFamily}
        >
          {isDeletingFamily ? (
            <ActivityIndicator color="#C62828" />
          ) : (
            <Text
              style={
                styles.deleteFamilyButtonText
              }
            >
              Excluir família
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </ScreenScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flexGrow: 1,
    padding: 24,
    paddingBottom: 40,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    padding: 24,
  },
  title: {
    color: Colors.textDark,
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 24,
  },
  section: {
    marginTop: 32,
  },
  sectionTitle: {
    color: Colors.textDark,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  helperText: {
    color: Colors.textGray,
    fontSize: 14,
    marginBottom: 12,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: Colors.textDark,
    fontSize: 16,
  },
  primaryButton: {
    backgroundColor: Colors.primary,
    borderRadius: 28,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 16,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 28,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 12,
  },
  secondaryButtonText: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.5,
  },
  inviteCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  inviteCode: {
    color: Colors.textDark,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 3,
  },
  memberCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  responsibleCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
  },
  memberContent: {
    flex: 1,
  },
  memberName: {
    color: Colors.textDark,
    fontSize: 16,
    fontWeight: '600',
  },
  memberInfo: {
    color: Colors.textGray,
    fontSize: 14,
    marginTop: 4,
  },
  points: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  warningText: {
    color: '#A15C00',
    fontSize: 13,
    marginTop: 8,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  roleButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 20,
    paddingVertical: 10,
    alignItems: 'center',
  },
  roleButtonText: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  removeButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  removeButtonText: {
    color: '#C62828',
    fontSize: 14,
    fontWeight: '700',
  },
  removeResponsibleButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#C62828',
    borderRadius: 20,
    paddingVertical: 10,
    alignItems: 'center',
  },
  removeResponsibleButtonText: {
    color: '#C62828',
    fontSize: 14,
    fontWeight: '700',
  },
  emptyText: {
    color: Colors.textGray,
    fontSize: 14,
  },
  errorText: {
    color: Colors.textDark,
    fontSize: 15,
    textAlign: 'center',
  },
  dangerSection: {
    marginTop: 40,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  dangerTitle: {
    color: '#C62828',
    fontSize: 18,
    fontWeight: '700',
  },
  dangerDescription: {
    color: Colors.textGray,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
  deleteFamilyButton: {
    borderWidth: 1,
    borderColor: '#C62828',
    borderRadius: 28,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 16,
  },
  deleteFamilyButtonText: {
    color: '#C62828',
    fontSize: 16,
    fontWeight: '700',
  },
});