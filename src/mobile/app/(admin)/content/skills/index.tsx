import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { createSkill, deleteSkill, listSkills } from "../../../../src/api/adminContent";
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
import { PATHWAYS, PATHWAY_META, type Pathway } from "../../../../src/types/pathway";
import type { Skill, SkillType } from "../../../../src/types/skills";

const SKILL_TYPES: SkillType[] = ["hard", "soft"];

export default function AdminSkills() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [isCore, setIsCore] = useState(true);
  const [pathway, setPathway] = useState<Pathway>("smet");
  const [skillType, setSkillType] = useState<SkillType>("hard");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      const data = await listSkills(token);
      if (cancelled) return;
      setSkills(data.sort((a, b) => a.order_index - b.order_index));
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const load = useCallback(async () => {
    if (!token) return;
    const data = await listSkills(token);
    setSkills(data.sort((a, b) => a.order_index - b.order_index));
  }, [token]);

  const handleCreate = async () => {
    if (!token || !name.trim()) return;
    setCreating(true);
    try {
      await createSkill(
        {
          skill_name: name.trim(),
          pathway: isCore ? null : pathway,
          skill_type: isCore ? null : skillType,
          order_index: skills.length,
        },
        token,
      );
      setName("");
      setShowAdd(false);
      await load();
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (skillId: string) => {
    if (!token) return;
    await deleteSkill(skillId, token);
    await load();
  };

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <SectionHeader title="Skills" />
          <Pressable onPress={() => setShowAdd((v) => !v)} hitSlop={10} style={styles.addBtn}>
            <Ionicons name={showAdd ? "close" : "add"} size={22} color={colors.textInverse} />
          </Pressable>
        </View>

        {showAdd ? (
          <Card style={styles.addCard}>
            <TextField placeholder="Skill name" value={name} onChangeText={setName} />
            <View style={styles.typeRow}>
              <Badge label="Core" showDot={false} selected={isCore} onPress={() => setIsCore(true)} />
              <Badge label="Pathway" showDot={false} selected={!isCore} onPress={() => setIsCore(false)} />
            </View>

            {!isCore ? (
              <>
                <View style={styles.typeRow}>
                  {PATHWAYS.map((p) => (
                    <Badge
                      key={p}
                      label={PATHWAY_META[p].label}
                      showDot={false}
                      selected={pathway === p}
                      onPress={() => setPathway(p)}
                    />
                  ))}
                </View>
                <View style={styles.typeRow}>
                  {SKILL_TYPES.map((t) => (
                    <Badge
                      key={t}
                      label={t}
                      showDot={false}
                      selected={skillType === t}
                      onPress={() => setSkillType(t)}
                    />
                  ))}
                </View>
              </>
            ) : null}

            <PrimaryButton
              label="Add Skill"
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
        ) : skills.length === 0 ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              illustration={<EmptyProgress size={96} />}
              title="No skills yet"
              body="Add your first skill above."
            />
          </Card>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            <Card style={styles.listCard}>
              {skills.map((skill, i) => (
                <View key={skill.id} style={[styles.row, i === skills.length - 1 && styles.rowLast]}>
                  <View style={styles.rowInfo}>
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {skill.skill_name}
                    </Text>
                    <Text style={styles.rowMeta}>
                      {skill.pathway ? `${PATHWAY_META[skill.pathway].label} · ${skill.skill_type}` : "Core"}
                    </Text>
                  </View>
                  <Pressable onPress={() => handleDelete(skill.id)} hitSlop={10}>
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
    flexWrap: "wrap",
    gap: 8,
  },
  addSubmit: {
    alignSelf: "flex-start",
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
