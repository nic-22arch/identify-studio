import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  createProgramModule,
  deleteProgramModule,
  listProgramModules,
} from "../../../../src/api/adminContent";
import { Badge } from "../../../../src/components/Badge";
import { Card } from "../../../../src/components/Card";
import { EmptyState } from "../../../../src/components/EmptyState";
import { EmptyProgress } from "../../../../src/components/illustrations/EmptyProgress";
import { PrimaryButton } from "../../../../src/components/PrimaryButton";
import { SectionHeader } from "../../../../src/components/SectionHeader";
import { Skeleton } from "../../../../src/components/Skeleton";
import { TextField } from "../../../../src/components/TextField";
import { useAuth } from "../../../../src/hooks/useAuth";
import { colors, spacing } from "../../../../src/theme/tokens";
import type { ModuleTypeValue, ProgramModule } from "../../../../src/types/programModule";

const MODULE_TYPES: ModuleTypeValue[] = ["mandatory", "pathway"];

export default function AdminModules() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [modules, setModules] = useState<ProgramModule[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [moduleType, setModuleType] = useState<ModuleTypeValue>("mandatory");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      const data = await listProgramModules(token);
      if (cancelled) return;
      setModules(data);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const load = useCallback(async () => {
    if (!token) return;
    const data = await listProgramModules(token);
    setModules(data);
  }, [token]);

  const handleCreate = async () => {
    if (!token || !name.trim()) return;
    setCreating(true);
    try {
      await createProgramModule({ module_name: name.trim(), module_type: moduleType }, token);
      setName("");
      setShowAdd(false);
      await load();
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (moduleId: string) => {
    if (!token) return;
    await deleteProgramModule(moduleId, token);
    await load();
  };

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <SectionHeader title="Program Modules" />
          <Pressable onPress={() => setShowAdd((v) => !v)} hitSlop={10} style={styles.addBtn}>
            <Ionicons name={showAdd ? "close" : "add"} size={22} color={colors.textInverse} />
          </Pressable>
        </View>

        {showAdd ? (
          <Card style={styles.addCard}>
            <TextField placeholder="Module name" value={name} onChangeText={setName} />
            <View style={styles.typeRow}>
              {MODULE_TYPES.map((t) => (
                <Badge
                  key={t}
                  label={t}
                  showDot={false}
                  selected={moduleType === t}
                  onPress={() => setModuleType(t)}
                />
              ))}
            </View>
            <PrimaryButton
              label="Add Module"
              onPress={handleCreate}
              loading={creating}
              disabled={!name.trim()}
              size="small"
              style={styles.addSubmit}
            />
          </Card>
        ) : null}

        {loading ? (
          <View style={styles.skeletonCard}>
            {[0, 1].map((i) => (
              <Skeleton key={i} height={56} style={styles.skeletonRow} />
            ))}
          </View>
        ) : modules.length === 0 ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              illustration={<EmptyProgress size={96} />}
              title="No modules yet"
              body="Add your first program module to start building the curriculum."
            />
          </Card>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            <Card style={styles.listCard}>
              {modules.map((module, i) => (
                <View key={module.id} style={[styles.row, i === modules.length - 1 && styles.rowLast]}>
                  <Pressable
                    style={styles.rowInfo}
                    onPress={() =>
                      router.push({
                        pathname: "/(admin)/content/modules/[moduleId]/lessons",
                        params: { moduleId: module.id, moduleName: module.module_name },
                      })
                    }
                  >
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {module.module_name}
                    </Text>
                    <Text style={styles.rowMeta}>
                      {module.module_type}
                      {module.pathway ? ` · ${module.pathway}` : ""}
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => handleDelete(module.id)} hitSlop={10}>
                    <Ionicons name="trash-outline" size={18} color={colors.coral} />
                  </Pressable>
                </View>
              ))}
            </Card>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    padding: spacing.lg,
    paddingBottom: 0,
    gap: spacing.lg,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.navy,
    alignItems: "center",
    justifyContent: "center",
  },
  addCard: {
    gap: spacing.sm,
  },
  typeRow: {
    flexDirection: "row",
    gap: 8,
  },
  addSubmit: {
    alignSelf: "flex-start",
    marginTop: 4,
  },
  emptyCard: {
    paddingVertical: 32,
  },
  listCard: {
    padding: 0,
    overflow: "hidden",
    marginBottom: 140,
  },
  skeletonCard: {
    gap: spacing.md,
  },
  skeletonRow: {
    borderRadius: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowInfo: {
    flex: 1,
  },
  rowTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "600",
  },
  rowMeta: {
    color: colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
    textTransform: "capitalize",
  },
});
