import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { createQuestion, listQuestions } from "../../../../src/api/adminContent";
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
import type { Question, QuestionOption, QuestionType } from "../../../../src/types/assessment";

const TYPES: QuestionType[] = ["likert", "multiple_choice"];

export default function AdminQuestions() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [text, setText] = useState("");
  const [type, setType] = useState<QuestionType>("likert");
  const [weights, setWeights] = useState<Record<Pathway, string>>({
    smet: "",
    music_and_movement: "",
    academia: "",
    creative_art: "",
  });
  const [options, setOptions] = useState<{ label: string; pathway: Pathway }[]>([]);
  const [optionLabel, setOptionLabel] = useState("");
  const [optionPathway, setOptionPathway] = useState<Pathway>("smet");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await listQuestions();
      if (cancelled) return;
      setQuestions(data);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const load = useCallback(async () => {
    const data = await listQuestions();
    setQuestions(data);
  }, []);

  const addOption = () => {
    if (!optionLabel.trim()) return;
    setOptions((prev) => [...prev, { label: optionLabel.trim(), pathway: optionPathway }]);
    setOptionLabel("");
  };

  const handleCreate = async () => {
    if (!token || !text.trim()) return;
    setError(null);

    if (type === "likert") {
      const pathwayWeights: Partial<Record<Pathway, number>> = {};
      for (const pathway of PATHWAYS) {
        const value = Number(weights[pathway]);
        if (weights[pathway].trim() && !Number.isNaN(value)) pathwayWeights[pathway] = value;
      }
      if (Object.keys(pathwayWeights).length === 0) {
        setError("Enter at least one pathway weight.");
        return;
      }
      setCreating(true);
      try {
        await createQuestion({ text: text.trim(), question_type: type, pathway_weights: pathwayWeights }, token);
        resetForm();
        await load();
      } finally {
        setCreating(false);
      }
    } else {
      if (options.length === 0) {
        setError("Add at least one option.");
        return;
      }
      const requestOptions: QuestionOption[] = options.map((opt, i) => ({
        id: `opt-${i}`,
        label: opt.label,
        pathway_weights: { [opt.pathway]: 1.0 } as Partial<Record<Pathway, number>>,
      }));
      setCreating(true);
      try {
        await createQuestion(
          { text: text.trim(), question_type: type, pathway_weights: {}, options: requestOptions },
          token,
        );
        resetForm();
        await load();
      } finally {
        setCreating(false);
      }
    }
  };

  const resetForm = () => {
    setText("");
    setWeights({ smet: "", music_and_movement: "", academia: "", creative_art: "" });
    setOptions([]);
    setShowAdd(false);
  };

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.content}>
        <View style={styles.headerRow}>
          <SectionHeader title="Questions" />
          <Pressable onPress={() => setShowAdd((v) => !v)} hitSlop={10} style={styles.addBtn}>
            <Ionicons name={showAdd ? "close" : "add"} size={22} color={colors.textInverse} />
          </Pressable>
        </View>

        {showAdd ? (
          <ScrollView style={styles.addScroll}>
            <Card style={styles.addCard}>
              <TextField placeholder="Question text" value={text} onChangeText={setText} />
              <View style={styles.typeRow}>
                {TYPES.map((t) => (
                  <Badge
                    key={t}
                    label={t.replace("_", " ")}
                    showDot={false}
                    selected={type === t}
                    onPress={() => setType(t)}
                  />
                ))}
              </View>

              {type === "likert" ? (
                <View style={styles.weightsWrap}>
                  {PATHWAYS.map((pathway) => (
                    <TextField
                      key={pathway}
                      placeholder={`${PATHWAY_META[pathway].label} weight`}
                      value={weights[pathway]}
                      onChangeText={(v) => setWeights((prev) => ({ ...prev, [pathway]: v }))}
                      keyboardType="numeric"
                    />
                  ))}
                </View>
              ) : (
                <View style={styles.optionsWrap}>
                  {options.map((opt, i) => (
                    <Text key={i} style={styles.optionPreview}>
                      • {opt.label} ({PATHWAY_META[opt.pathway].label})
                    </Text>
                  ))}
                  <TextField placeholder="Option label" value={optionLabel} onChangeText={setOptionLabel} />
                  <View style={styles.typeRow}>
                    {PATHWAYS.map((pathway) => (
                      <Badge
                        key={pathway}
                        label={PATHWAY_META[pathway].label}
                        showDot={false}
                        selected={optionPathway === pathway}
                        onPress={() => setOptionPathway(pathway)}
                      />
                    ))}
                  </View>
                  <PrimaryButton
                    label="Add Option"
                    onPress={addOption}
                    disabled={!optionLabel.trim()}
                    size="small"
                    variant="gold"
                    style={styles.addOptionBtn}
                  />
                </View>
              )}

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <PrimaryButton
                label="Add Question"
                onPress={handleCreate}
                loading={creating}
                disabled={!text.trim()}
                size="small"
                style={styles.addSubmit}
              />
            </Card>
          </ScrollView>
        ) : null}

        {loading ? (
          <View style={styles.skeletonCard}>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} height={56} style={styles.skeletonRow} />
            ))}
          </View>
        ) : questions.length === 0 ? (
          <Card style={styles.emptyCard}>
            <EmptyState
              illustration={<EmptyProgress size={96} />}
              title="No questions yet"
              body="Add your first placement assessment question above."
            />
          </Card>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            <Card style={styles.listCard}>
              {questions.map((question, i) => (
                <View key={question.id} style={[styles.row, i === questions.length - 1 && styles.rowLast]}>
                  <Text style={styles.rowTitle} numberOfLines={2}>
                    {question.text}
                  </Text>
                  <Text style={styles.rowMeta}>{question.question_type.replace("_", " ")}</Text>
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
  addScroll: {
    maxHeight: 420,
  },
  addCard: {
    gap: spacing.sm,
  },
  typeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  weightsWrap: {
    gap: 4,
  },
  optionsWrap: {
    gap: spacing.sm,
  },
  optionPreview: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  addOptionBtn: {
    alignSelf: "flex-start",
  },
  addSubmit: {
    alignSelf: "flex-start",
    marginTop: 4,
  },
  error: {
    color: colors.coral,
    fontSize: 13,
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
    justifyContent: "space-between",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowTitle: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: "600",
  },
  rowMeta: {
    color: colors.textSecondary,
    fontSize: 12,
    textTransform: "capitalize",
  },
});
