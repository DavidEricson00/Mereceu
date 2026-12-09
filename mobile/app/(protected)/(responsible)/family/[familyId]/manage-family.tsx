import * as Clipboard from 'expo-clipboard';
import { router, useGlobalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

import { getFriendlyApiErrorMessage } from '@/api/error-messages';
import ScreenScrollView from '@/components/Screen';
import {
  AppText,
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  PointsBadge,
  SectionTitle,
  useToast,
} from '@/components/ui';
import { APP_ICONS, Colors, Radius, Spacing } from '@/constants/theme';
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

type ManageConfirmAction =
  | { type: 'regenerate-code' }
  | { type: 'remove-child'; childId: string; childName: string }
  | {
      type: 'change-role';
      responsibleId: string;
      responsibleName: string;
      newRole: 'ADMINISTRADOR' | 'RESPONSAVEL';
    }
  | {
      type: 'remove-responsible';
      responsibleId: string;
      responsibleName: string;
    }
  | { type: 'delete-family' }
  | null;

export default function ManageFamilyScreen() {
  const toast = useToast();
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
  const [removingChildId, setRemovingChildId] = useState<string | null>(null);
  const [updatingResponsibleId, setUpdatingResponsibleId] = useState<
    string | null
  >(null);
  const [removingResponsibleId, setRemovingResponsibleId] = useState<
    string | null
  >(null);

  const [confirmAction, setConfirmAction] =
    useState<ManageConfirmAction>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadFamily = useCallback(async () => {
    if (!familyId) {
      setErrorMessage('Família inválida.');
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setErrorMessage(null);

      const result = await getFamilyById(familyId);
      setFamily(result);
      setName(result.name);
    } catch (error) {
      setErrorMessage(getFriendlyApiErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [familyId]);

  useEffect(() => {
    void loadFamily();
  }, [loadFamily]);

  async function handleUpdateName() {
    const trimmedName = name.trim();

    if (!trimmedName) {
      toast.error('Informe o nome da família.');
      return;
    }

    if (!family) return;

    if (trimmedName === family.name) {
      toast.info('O nome da família não foi alterado.');
      return;
    }

    try {
      setIsSaving(true);
      await updateFamily(familyId, { name: trimmedName });
      setFamily((current) =>
        current ? { ...current, name: trimmedName } : current,
      );
      setName(trimmedName);
      toast.success('Nome da família atualizado!');
    } catch (error) {
      toast.error(getFriendlyApiErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleCopyInviteCode() {
    if (!family || !('inviteCode' in family)) return;

    try {
      await Clipboard.setStringAsync(family.inviteCode);
      toast.success('Código de convite copiado!');
    } catch {
      toast.error('Não foi possível copiar o código.');
    }
  }

  async function regenerateInviteCode() {
    try {
      setIsRegeneratingCode(true);
      const result = await regenerateFamilyInviteCode(familyId);
      setFamily((current) =>
        current && 'inviteCode' in current
          ? { ...current, inviteCode: result.inviteCode }
          : current,
      );
      setConfirmAction(null);
      toast.success('Novo código de convite gerado!');
    } catch (error) {
      setConfirmAction(null);
      toast.error(getFriendlyApiErrorMessage(error));
    } finally {
      setIsRegeneratingCode(false);
    }
  }

  async function handleAddChild() {
    const username = childUsername.trim();

    if (!username) {
      toast.error('Informe o username da criança.');
      return;
    }

    try {
      setIsAddingChild(true);
      const addedChild = await addFamilyChild(familyId, { username });
      setFamily((current) =>
        current
          ? { ...current, children: [...current.children, addedChild] }
          : current,
      );
      setChildUsername('');
      toast.success('Criança adicionada à família!');
    } catch (error) {
      toast.error(getFriendlyApiErrorMessage(error));
    } finally {
      setIsAddingChild(false);
    }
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
      setConfirmAction(null);
      toast.info('Criança removida da família.');
    } catch (error) {
      setConfirmAction(null);
      toast.error(getFriendlyApiErrorMessage(error));
    } finally {
      setRemovingChildId(null);
    }
  }

  async function changeResponsibleRole(
    responsibleId: string,
    newRole: 'ADMINISTRADOR' | 'RESPONSAVEL',
  ) {
    try {
      setUpdatingResponsibleId(responsibleId);
      await updateFamilyResponsibleRole(familyId, responsibleId, { newRole });
      setFamily((current) =>
        current
          ? {
              ...current,
              responsibles: current.responsibles.map((item) =>
                item.responsibleId === responsibleId
                  ? { ...item, role: newRole }
                  : item,
              ),
            }
          : current,
      );
      setConfirmAction(null);
      toast.success(
        newRole === 'ADMINISTRADOR'
          ? 'Responsável promovido para administrador!'
          : 'Administrador rebaixado para responsável.',
      );
    } catch (error) {
      setConfirmAction(null);
      toast.error(getFriendlyApiErrorMessage(error));
    } finally {
      setUpdatingResponsibleId(null);
    }
  }

  async function removeResponsible(responsibleId: string) {
    try {
      setRemovingResponsibleId(responsibleId);
      await removeFamilyResponsible(familyId, responsibleId);
      setFamily((current) =>
        current
          ? {
              ...current,
              responsibles: current.responsibles.filter(
                (item) => item.responsibleId !== responsibleId,
              ),
            }
          : current,
      );
      setConfirmAction(null);
      toast.info('Responsável removido da família.');
    } catch (error) {
      setConfirmAction(null);
      toast.error(getFriendlyApiErrorMessage(error));
    } finally {
      setRemovingResponsibleId(null);
    }
  }

  async function confirmDeleteFamily() {
    try {
      setIsDeletingFamily(true);
      await deleteFamily(familyId);
      setConfirmAction(null);
      toast.info('Família excluída.');
      router.replace('/(protected)/(responsible)/(main)/home');
    } catch (error) {
      setConfirmAction(null);
      toast.error(getFriendlyApiErrorMessage(error));
      setIsDeletingFamily(false);
    }
  }

  function handleConfirmDialog() {
    if (!confirmAction) return;

    switch (confirmAction.type) {
      case 'regenerate-code':
        void regenerateInviteCode();
        break;
      case 'remove-child':
        void removeChild(confirmAction.childId);
        break;
      case 'change-role':
        void changeResponsibleRole(
          confirmAction.responsibleId,
          confirmAction.newRole,
        );
        break;
      case 'remove-responsible':
        void removeResponsible(confirmAction.responsibleId);
        break;
      case 'delete-family':
        void confirmDeleteFamily();
        break;
    }
  }

  const isConfirmLoading =
    isRegeneratingCode ||
    removingChildId !== null ||
    updatingResponsibleId !== null ||
    removingResponsibleId !== null ||
    isDeletingFamily;

  const dialogConfig = (() => {
    if (!confirmAction) return null;

    switch (confirmAction.type) {
      case 'regenerate-code':
        return {
          title: 'Gerar novo código?',
          message:
            'O código atual deixará de funcionar imediatamente. Deseja gerar um novo?',
          confirmLabel: 'Gerar novo',
          tone: 'danger' as const,
        };
      case 'remove-child':
        return {
          title: 'Remover criança?',
          message: `Deseja remover ${confirmAction.childName} desta família? A conta da criança não será excluída.`,
          confirmLabel: 'Remover',
          tone: 'danger' as const,
        };
      case 'change-role':
        return {
          title: 'Alterar função?',
          message:
            confirmAction.newRole === 'ADMINISTRADOR'
              ? `Deseja promover ${confirmAction.responsibleName} para administrador?`
              : `Deseja rebaixar ${confirmAction.responsibleName} para responsável?`,
          confirmLabel: 'Confirmar',
          tone: 'primary' as const,
        };
      case 'remove-responsible':
        return {
          title: 'Remover responsável?',
          message: `Deseja remover ${confirmAction.responsibleName} desta família? A conta não será excluída.`,
          confirmLabel: 'Remover',
          tone: 'danger' as const,
        };
      case 'delete-family':
        return {
          title: 'Excluir família?',
          message:
            'Todos os membros serão desvinculados e tarefas e recompensas desta família serão removidas. Esta ação não pode ser desfeita.',
          confirmLabel: 'Excluir família',
          tone: 'danger' as const,
        };
    }
  })();

  if (isLoading) {
    return (
      <View style={styles.standaloneState}>
        <LoadingState count={3} />
      </View>
    );
  }

  if (errorMessage || !family) {
    return (
      <View style={styles.standaloneState}>
        <ErrorState
          message={errorMessage ?? 'Não foi possível carregar a família.'}
          onRetry={() => void loadFamily()}
        />
      </View>
    );
  }

  const adminCount = family.responsibles.filter(
    (item) => item.role === 'ADMINISTRADOR',
  ).length;

  return (
    <>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScreenScrollView
          style={styles.screen}
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.headerBlock}>
            <AppText variant="title">Gerenciar família</AppText>
            <AppText variant="body" color="textSecondary">
              Edite o nome, gerencie membros e controle o código de convite.
            </AppText>
          </View>

          <Card variant="elevated" style={styles.card}>
            <SectionTitle title="Nome da família" />
            <Input
              value={name}
              onChangeText={setName}
              placeholder="Nome da família"
              editable={!isSaving}
            />
            <Button
              title="Salvar nome"
              variant="primary"
              loading={isSaving}
              disabled={isSaving || name.trim() === family.name}
              haptic
              onPress={() => void handleUpdateName()}
            />
          </Card>

          {'inviteCode' in family ? (
            <Card variant="elevated" style={styles.card}>
              <SectionTitle title="Código de convite" />

              <View style={styles.inviteBox}>
                <AppText
                  variant="pointsMedium"
                  color="primary"
                  style={styles.inviteCode}
                >
                  {family.inviteCode}
                </AppText>
              </View>

              <View style={styles.rowActions}>
                <Button
                  title="Copiar"
                  variant="secondary"
                  icon={APP_ICONS.copy}
                  onPress={() => void handleCopyInviteCode()}
                  style={styles.flexButton}
                />
                <Button
                  title="Novo código"
                  variant="ghost"
                  icon={APP_ICONS.refresh}
                  loading={isRegeneratingCode}
                  disabled={isRegeneratingCode}
                  onPress={() => setConfirmAction({ type: 'regenerate-code' })}
                  style={styles.flexButton}
                />
              </View>
            </Card>
          ) : null}

          <Card variant="elevated" style={styles.card}>
            <SectionTitle title="Adicionar criança" />
            <Input
              label="Username da criança"
              value={childUsername}
              onChangeText={setChildUsername}
              placeholder="Ex.: lucas123"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!isAddingChild}
              helperText="A criança já precisa ter uma conta cadastrada."
            />
            <Button
              title="Adicionar criança"
              variant="primary"
              icon={APP_ICONS.add}
              loading={isAddingChild}
              disabled={isAddingChild || !childUsername.trim()}
              haptic
              onPress={() => void handleAddChild()}
            />
          </Card>

          <View style={styles.section}>
            <SectionTitle title="Crianças da família" />

            {family.children.length === 0 ? (
              <EmptyState
                icon={APP_ICONS.child}
                title="Nenhuma criança vinculada"
                description="Use o formulário acima para adicionar uma criança pelo username."
              />
            ) : (
              <View style={styles.list}>
                {family.children.map((item) => {
                  const isRemoving = removingChildId === item.childId;

                  return (
                    <Card key={item.id} variant="elevated" style={styles.memberCard}>
                      <View style={styles.memberTop}>
                        <Avatar
                          name={item.child.name}
                          uri={item.child.photoUrl}
                          size={48}
                        />
                        <View style={styles.memberText}>
                          <AppText variant="bodySemiBold" numberOfLines={1}>
                            {item.child.name}
                          </AppText>
                          <AppText variant="caption" color="textGray">
                            @{item.child.username}
                          </AppText>
                        </View>
                        <PointsBadge points={item.points} size="sm" />
                      </View>

                      <Button
                        title="Remover da família"
                        variant="danger"
                        size="sm"
                        icon={APP_ICONS.trash}
                        loading={isRemoving}
                        disabled={isRemoving}
                        onPress={() =>
                          setConfirmAction({
                            type: 'remove-child',
                            childId: item.childId,
                            childName: item.child.name,
                          })
                        }
                      />
                    </Card>
                  );
                })}
              </View>
            )}
          </View>

          <View style={styles.section}>
            <SectionTitle title="Responsáveis da família" />

            {family.responsibles.length === 0 ? (
              <EmptyState
                icon={APP_ICONS.family}
                title="Nenhum responsável encontrado"
                description="Os responsáveis vinculados aparecerão aqui."
              />
            ) : (
              <View style={styles.list}>
                {family.responsibles.map((item) => {
                  const isUpdating =
                    updatingResponsibleId === item.responsibleId;
                  const isRemoving =
                    removingResponsibleId === item.responsibleId;
                  const isLastAdmin =
                    item.role === 'ADMINISTRADOR' && adminCount === 1;
                  const isCurrentUser = item.responsibleId === session.user.id;
                  const nextRole =
                    item.role === 'ADMINISTRADOR'
                      ? 'RESPONSAVEL'
                      : 'ADMINISTRADOR';

                  return (
                    <Card key={item.id} variant="elevated" style={styles.memberCard}>
                      <View style={styles.memberTop}>
                        <Avatar
                          name={item.responsible.name}
                          uri={item.responsible.photoUrl}
                          size={48}
                        />
                        <View style={styles.memberText}>
                          <AppText variant="bodySemiBold" numberOfLines={1}>
                            {item.responsible.name}
                            {isCurrentUser ? ' (você)' : ''}
                          </AppText>
                          <Badge
                            label={
                              item.role === 'ADMINISTRADOR'
                                ? 'Administrador'
                                : 'Responsável'
                            }
                            tone={
                              item.role === 'ADMINISTRADOR'
                                ? 'primary'
                                : 'neutral'
                            }
                          />
                        </View>
                      </View>

                      {isLastAdmin ? (
                        <AppText variant="caption" color="goldDark">
                          A família precisa manter pelo menos um administrador.
                        </AppText>
                      ) : null}

                      <View style={styles.rowActions}>
                        <Button
                          title={
                            item.role === 'ADMINISTRADOR'
                              ? 'Rebaixar'
                              : 'Promover'
                          }
                          variant="secondary"
                          size="sm"
                          loading={isUpdating}
                          disabled={isUpdating || isLastAdmin}
                          onPress={() =>
                            setConfirmAction({
                              type: 'change-role',
                              responsibleId: item.responsibleId,
                              responsibleName: item.responsible.name,
                              newRole: nextRole,
                            })
                          }
                          style={styles.flexButton}
                        />

                        {!isCurrentUser ? (
                          <Button
                            title="Remover"
                            variant="danger"
                            size="sm"
                            loading={isRemoving}
                            disabled={isRemoving || isLastAdmin}
                            onPress={() =>
                              setConfirmAction({
                                type: 'remove-responsible',
                                responsibleId: item.responsibleId,
                                responsibleName: item.responsible.name,
                              })
                            }
                            style={styles.flexButton}
                          />
                        ) : null}
                      </View>
                    </Card>
                  );
                })}
              </View>
            )}
          </View>

          <Card variant="default" style={styles.dangerZone}>
            <AppText variant="subtitle" color="danger">
              Excluir família
            </AppText>
            <AppText variant="caption" color="textSecondary">
              Remove definitivamente a família, suas tarefas e recompensas. As
              contas dos membros continuam existindo.
            </AppText>
            <Button
              title="Excluir família"
              variant="danger"
              icon={APP_ICONS.trash}
              loading={isDeletingFamily}
              disabled={isDeletingFamily}
              onPress={() => setConfirmAction({ type: 'delete-family' })}
            />
          </Card>
        </ScreenScrollView>
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={confirmAction !== null && dialogConfig !== null}
        title={dialogConfig?.title ?? ''}
        message={dialogConfig?.message ?? ''}
        confirmLabel={dialogConfig?.confirmLabel ?? 'Confirmar'}
        cancelLabel="Cancelar"
        tone={dialogConfig?.tone ?? 'primary'}
        loading={isConfirmLoading}
        onCancel={() => {
          if (!isConfirmLoading) {
            setConfirmAction(null);
          }
        }}
        onConfirm={handleConfirmDialog}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  standaloneState: {
    flex: 1,
    backgroundColor: Colors.background,
    padding: Spacing.lg,
    justifyContent: 'center',
  },
  headerBlock: {
    gap: Spacing.xxs,
  },
  card: {
    gap: Spacing.md,
  },
  inviteBox: {
    backgroundColor: Colors.primarySoft,
    borderRadius: Radius.md,
    borderCurve: 'continuous',
    paddingVertical: Spacing.md,
    alignItems: 'center',
  },
  inviteCode: {
    letterSpacing: 3,
  },
  rowActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  flexButton: {
    flex: 1,
  },
  section: {
    gap: Spacing.sm,
  },
  list: {
    gap: Spacing.sm,
  },
  memberCard: {
    gap: Spacing.sm,
  },
  memberTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  memberText: {
    flex: 1,
    alignItems: 'flex-start',
    gap: Spacing.xxs,
  },
  dangerZone: {
    gap: Spacing.sm,
    borderColor: Colors.danger,
  },
});
