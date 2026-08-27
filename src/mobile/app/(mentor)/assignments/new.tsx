import { Ionicons } from "@expo/vector-icons";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import * as DocumentPicker from "expo-document-picker";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { addAssignmentAttachment, createAssignment } from "../../../src/api/assignments";
import { ApiError } from "../../../src/api/client";
import { listMyStudents } from "../../../src/api/mentor";
import { Card } from "../../../src/components/Card";
import { PrimaryButton } from "../../../src/components/PrimaryButton";
import { SectionHeader } from "../../../src/components/SectionHeader";
import { TextField } from "../../../src/components/TextField";
import { useAuth } from "../../../src/hooks/useAuth";
import { colors, radii, spacing } from "../../../src/theme/tokens";
import type { ManagedStudent } from "../../../src/types/mentor";

interface PickedFile {
  uri: string;
  name: string;
  mimeType?: string | null;
}

function formatDateTime(date: Date): string {
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function NewAssignment() {
  const { token } = useAuth();
  const [students, setStudents] = useState<ManagedStudent[]>([]);
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [rubric, setRubric] = useState("");
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [files, setFiles] = useState<PickedFile[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    listMyStudents(token).then(setStudents);
  }, [token]);

  const handleDateChange = (_event: DateTimePickerEvent, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) setDueDate(selectedDate);
  };

  const toggleStudent = (studentId: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId],
    );
  };

  const handlePickFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({ multiple: true, copyToCacheDirectory: true });
    if (result.canceled) return;
    setFiles((prev) => [
      ...prev,
      ...result.assets.map((asset) => ({ uri: asset.uri, name: asset.name, mimeType: asset.mimeType })),
    ]);
  };

  const removeFile = (uri: string) => {
    setFiles((prev) => prev.filter((f) => f.uri !== uri));
  };

  const isFormValid = title.trim().length > 0 && dueDate !== null;

  const handleSubmit = async () => {
    if (!token || !dueDate) return;
    setError(null);
    setSubmitting(true);
    try {
      const assignment = await createAssignment(
        {
          title: title.trim(),
          instructions: instructions.trim() || undefined,
          rubric: rubric.trim() || undefined,
          due_date: dueDate.toISOString(),
          student_ids: selectedStudentIds,
        },
        token,
      );

      for (const file of files) {
        // Sequential — mirrors avatar upload's one-file-at-a-time shape; keeps
        // upload order predictable and errors attributable to a single file.
        await addAssignmentAttachment(assignment.id, file, token);
      }

      router.replace(`/(mentor)/assignments/${assignment.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't create the assignment. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <SectionHeader title="New Assignment" />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Card style={styles.card}>
          <TextField placeholder="Title" value={title} onChangeText={setTitle} autoCapitalize="sentences" />
          <TextField
            placeholder="Instructions (optional)"
            value={instructions}
            onChangeText={setInstructions}
            autoCapitalize="sentences"
          />
          <TextField
            placeholder="Rubric (optional)"
            value={rubric}
            onChangeText={setRubric}
            autoCapitalize="sentences"
          />

          <Pressable style={styles.dateField} onPress={() => setShowDatePicker(true)}>
            <View style={styles.dateFieldLeft}>
              <Ionicons name="calendar-outline" size={19} color={colors.textMuted} />
              <Text style={dueDate ? styles.dateValue : styles.datePlaceholder}>
                {dueDate ? formatDateTime(dueDate) : "Due date"}
              </Text>
            </View>
          </Pressable>
          {showDatePicker ? (
            <DateTimePicker
              value={dueDate ?? new Date()}
              mode="datetime"
              display="default"
              minimumDate={new Date()}
              onChange={handleDateChange}
            />
          ) : null}
        </Card>

        <Card style={styles.card}>
          <Text style={styles.label}>Students</Text>
          <View style={styles.chipRow}>
            {students.map((student) => (
              <Chip
                key={student.student_id}
                label={student.student_id}
                selected={selectedStudentIds.includes(student.student_id)}
                onPress={() => toggleStudent(student.student_id)}
              />
            ))}
            {students.length === 0 ? <Text style={styles.emptyText}>No students linked to you yet.</Text> : null}
          </View>
        </Card>

        <Card style={styles.card}>
          <Text style={styles.label}>Attachments</Text>
          {files.map((file) => (
            <View key={file.uri} style={styles.fileRow}>
              <Ionicons name="document-outline" size={18} color={colors.textMuted} />
              <Text style={styles.fileName} numberOfLines={1}>
                {file.name}
              </Text>
              <Pressable onPress={() => removeFile(file.uri)} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={colors.textMuted} />
              </Pressable>
            </View>
          ))}
          <Pressable style={styles.addFileButton} onPress={handlePickFile}>
            <Ionicons name="attach-outline" size={18} color={colors.navy} />
            <Text style={styles.addFileLabel}>Add file</Text>
          </Pressable>
        </Card>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <PrimaryButton
          label="Create Assignment"
          onPress={handleSubmit}
          loading={submitting}
          disabled={!isFormValid}
          style={styles.submitBtn}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Text
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected, selected && styles.chipLabelSelected]}
      numberOfLines={1}
    >
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.backgroundAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: 140,
  },
  card: {
    gap: spacing.xs,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
  dateField: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colors.inputFill,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginVertical: 8,
  },
  dateFieldLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dateValue: {
    color: colors.textPrimary,
    fontSize: 15,
  },
  datePlaceholder: {
    color: colors.textMuted,
    fontSize: 15,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.backgroundAlt,
    color: colors.navy,
    fontSize: 12,
    fontWeight: "700",
    maxWidth: 160,
    overflow: "hidden",
  },
  chipSelected: {
    backgroundColor: colors.navy,
  },
  chipLabelSelected: {
    color: colors.textInverse,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 13,
  },
  fileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
  },
  fileName: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 13,
  },
  addFileButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
  },
  addFileLabel: {
    color: colors.navy,
    fontSize: 13,
    fontWeight: "700",
  },
  error: {
    color: colors.coral,
    fontSize: 13,
    textAlign: "center",
  },
  submitBtn: {
    marginTop: spacing.sm,
  },
});
