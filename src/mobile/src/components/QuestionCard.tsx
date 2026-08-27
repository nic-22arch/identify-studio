import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radii, spacing } from "../theme/tokens";
import { Card } from "./Card";

/**
 * Deliberately weaker than `Question`/`SHSQuestion` — this card never touches
 * pathway/track weights, only text/options, so it's reused as-is by both the
 * core IDENTIFY assessment and the SHS Course Pathway assessment (#75).
 */
interface QuestionLike {
  id: string;
  text: string;
  question_type: "likert" | "multiple_choice";
  options: { id: string; label: string }[] | null;
}

interface AnswerLike {
  question_id: string;
  response_value?: number | null;
  selected_option_id?: string | null;
}

interface QuestionCardProps {
  question: QuestionLike;
  value: AnswerLike | undefined;
  onChange: (answer: AnswerLike) => void;
}

export function QuestionCard({ question, value, onChange }: QuestionCardProps) {
  return (
    <Card style={styles.card}>
      <Text style={styles.text}>{question.text}</Text>

      {question.question_type === "likert" ? (
        <View>
          <View style={styles.likertRow}>
            {[1, 2, 3, 4, 5].map((score) => {
              const selected = value?.response_value === score;
              return (
                <Pressable
                  key={score}
                  onPress={() => onChange({ question_id: question.id, response_value: score })}
                  hitSlop={8}
                >
                  <View style={[styles.likertCircle, selected && styles.likertCircleSelected]}>
                    <Text style={[styles.likertNumber, selected && styles.likertNumberSelected]}>
                      {score}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.likertCaptionRow}>
            <Text style={styles.likertCaption}>Strongly disagree</Text>
            <Text style={styles.likertCaption}>Strongly agree</Text>
          </View>
        </View>
      ) : (
        <View style={styles.optionsList}>
          {(question.options ?? []).map((option) => {
            const selected = value?.selected_option_id === option.id;
            return (
              <Pressable
                key={option.id}
                onPress={() =>
                  onChange({ question_id: question.id, selected_option_id: option.id })
                }
                style={[styles.option, selected && styles.optionSelected]}
              >
                <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.lg,
  },
  text: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.textPrimary,
    lineHeight: 26,
  },
  likertRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  likertCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  likertCircleSelected: {
    backgroundColor: colors.navy,
    borderColor: colors.navy,
  },
  likertNumber: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  likertNumberSelected: {
    color: colors.textInverse,
  },
  likertCaptionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.sm,
  },
  likertCaption: {
    fontSize: 11,
    color: colors.textMuted,
    maxWidth: 90,
  },
  optionsList: {
    gap: spacing.sm,
  },
  option: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
  },
  optionSelected: {
    borderColor: colors.navy,
    backgroundColor: colors.navySoft,
  },
  optionLabel: {
    fontSize: 15,
    color: colors.textPrimary,
    fontWeight: "500",
  },
  optionLabelSelected: {
    fontWeight: "700",
  },
});
