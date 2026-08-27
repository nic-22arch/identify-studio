import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  addAssignmentAttachment,
  deleteAssignmentAttachment,
  getAssignment,
  gradeAssignmentSubmission,
  listAssignmentSubmissions,
  listSubmissionAttachmentsForMentor,
} from "../../../src/api/assignments";
import { ApiError } from "../../../src/api/client";
import { AppModal } from "../../../src/components/AppModal";
import { Card } from "../../../src/components/Card";
import { GradeBadge } from "../../../src/components/GradeBadge";
import { PrimaryButton } from "../../../src/components/PrimaryButton";
import { SectionHeader } from "../../../src/components/SectionHeader";
import { Skeleton } from "../../../src/components/Skeleton";
import { TextField } from "../../../src/components/TextField";
import { useAuth } from "../../../src/hooks/useAuth";
import { colors, spacing } from "../../../src/theme/tokens";
import type {
  AssignmentDetail,
  AssignmentSubmission,
  SubmissionAttachment,
} from "../../../src/types/assignment";

function SubmissionGrader({
  submission,
  token,
  onGraded,
}: {
  submission: AssignmentSubmission;
  token: string;
  onGraded: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [attachments, setAttachments] = useState<SubmissionAttachment[]>([]);
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isGraded = submission.status === "graded";

  const toggle = () => {
    if (expanded) {
      setExpanded(false);
      return;
    }
    setExpanded(true);
    listSubmissionAttachmentsForMentor(submission.id, token).then(setAttachments);
  };

  const handleGrade = async () => {
    const numericScore = Number(score);
    if (Number.isNaN(numericScore)) {
      setError("Enter a valid numeric score.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await gradeAssignmentSubmission(
        submission.id,
        { score: numericScore, feedback: feedback.trim() || undefined },
        token,
      );
      onGraded();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't submit the grade. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View>
      <Pressable style={styles.submissionRow} onPress={toggle}>
        <Text style={styles.bodyText}>{submission.student_id}</Text>
        <GradeBadge status={submission.status} />
      </Pressable>

      {expanded ? (
        <View style={styles.graderPanel}>
          {attachments.length === 0 ? (
            <Text style={styles.emptyText}>No files submitted.</Text>
          ) : (
            attachments.map((attachment) => (
              <Text
                key={attachment.id}
                style={styles.fileName}
                numberOfLines={1}
                onPress={() => Linking.openURL(attachment.url)}
              >
                {attachment.file_name}
              </Text>
            ))
          )}

          {isGraded ? (
            <Text style={styles.bodyText}>
              Score: {submission.score} · {submission.feedback || "No feedback"}
            </Text>
          ) : (
            <>
              <TextField
                placeholder="Score (e.g. 8.5)"
                value={score}
                onChangeText={setScore}
                keyboardType="numeric"
              />
              <TextField placeholder="Feedback (optional)" value={feedback} onChangeText={setFeedback} />
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <PrimaryButton
                label="Submit Grade"
                onPress={handleGrade}
                loading={submitting}
                disabled={!score.trim()}
                style={styles.submitBtn}
              />
            </>
          )}
        </View>
      ) : null}
    </View>
  );
}

export default function AssignmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [assignment, setAssignment] = useState<AssignmentDetail | null>(null);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [deletingAttachmentId, setDeletingAttachmentId] = useState<string | null>(null);

  const reload = useCallback(() => {
    if (!token || !id) return;
    Promise.all([getAssignment(id, token), listAssignmentSubmissions(id, token)])
      .then(([assignmentData, submissionData]) => {
        setAssignment(assignmentData);
        setSubmissions(submissionData);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : "Couldn't load this assignment.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [token, id]);

  useEffect(() => {
    reload();
  }, [reload]);

  const handleAddFile = async () => {
    if (!token || !assignment) return;
    const result = await DocumentPicker.getDocumentAsync({ multiple: true, copyToCacheDirectory: true });
    if (result.canceled) return;
    setUploading(true);
    try {
      for (const asset of result.assets) {
        await addAssignmentAttachment(
          assignment.id,
          { uri: asset.uri, name: asset.name, mimeType: asset.mimeType },
          token,
        );
      }
      reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't upload the file. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteAttachment = async () => {
    if (!token || !assignment || !deletingAttachmentId) return;
    try {
      await deleteAssignmentAttachment(assignment.id, deletingAttachmentId, token);
      setDeletingAttachmentId(null);
      reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't remove the file. Please try again.");
      setDeletingAttachmentId(null);
    }
  };

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <SectionHeader title="Assignment" />
      </View>

      {loading ? (
        <View style={styles.content}>
          <Skeleton height={140} radius={22} />
        </View>
      ) : !assignment ? (
        <View style={styles.content}>
          <Text style={styles.notFound}>{error ?? "This assignment couldn't be found."}</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Card style={styles.infoCard}>
            <Text style={styles.title}>{assignment.title}</Text>
            <Text style={styles.meta}>Due {new Date(assignment.due_date).toLocaleString()}</Text>
            {assignment.instructions ? (
              <>
                <Text style={styles.groupTitle}>Instructions</Text>
                <Text style={styles.bodyText}>{assignment.instructions}</Text>
              </>
            ) : null}
            {assignment.rubric ? (
              <>
                <Text style={styles.groupTitle}>Rubric</Text>
                <Text style={styles.bodyText}>{assignment.rubric}</Text>
              </>
            ) : null}
          </Card>

          <Card style={styles.card}>
            <Text style={styles.groupTitle}>Students ({assignment.targets.length})</Text>
            {assignment.targets.length === 0 ? (
              <Text style={styles.emptyText}>No students assigned yet.</Text>
            ) : (
              assignment.targets.map((target) => (
                <Text key={target.id} style={styles.bodyText}>
                  {target.student_id}
                </Text>
              ))
            )}
          </Card>

          <Card style={styles.card}>
            <Text style={styles.groupTitle}>Attachments</Text>
            {assignment.attachments.length === 0 ? (
              <Text style={styles.emptyText}>No attachments.</Text>
            ) : (
              assignment.attachments.map((attachment) => (
                <View key={attachment.id} style={styles.fileRow}>
                  <Ionicons name="document-outline" size={18} color={colors.textMuted} />
                  <Text
                    style={styles.fileName}
                    numberOfLines={1}
                    onPress={() => Linking.openURL(attachment.url)}
                  >
                    {attachment.file_name}
                  </Text>
                  <Pressable onPress={() => setDeletingAttachmentId(attachment.id)} hitSlop={8}>
                    <Ionicons name="trash-outline" size={18} color={colors.coral} />
                  </Pressable>
                </View>
              ))
            )}
            <Pressable style={styles.addFileButton} onPress={handleAddFile} disabled={uploading}>
              <Ionicons name="attach-outline" size={18} color={colors.navy} />
              <Text style={styles.addFileLabel}>{uploading ? "Uploading..." : "Add file"}</Text>
            </Pressable>
          </Card>

          <Card style={styles.card}>
            <Text style={styles.groupTitle}>Submissions ({submissions.length})</Text>
            {submissions.length === 0 ? (
              <Text style={styles.emptyText}>No submissions yet.</Text>
            ) : (
              submissions.map((submission) => (
                <SubmissionGrader
                  key={submission.id}
                  submission={submission}
                  token={token as string}
                  onGraded={reload}
                />
              ))
            )}
          </Card>

          {error ? <Text style={styles.error}>{error}</Text> : null}
        </ScrollView>
      )}

      <AppModal
        visible={deletingAttachmentId !== null}
        onClose={() => setDeletingAttachmentId(null)}
        icon="trash-outline"
        danger
        title="Remove attachment"
        body="This file will no longer be available to assigned students."
        primaryLabel="Remove"
        onPrimary={handleDeleteAttachment}
      />
    </SafeAreaView>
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
  content: {
    flex: 1,
    padding: spacing.lg,
  },
  notFound: {
    color: colors.textSecondary,
    fontSize: 15,
    textAlign: "center",
  },
  scroll: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: 140,
  },
  infoCard: {
    gap: 8,
    alignItems: "flex-start",
  },
  card: {
    gap: spacing.sm,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: "700",
  },
  meta: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  groupTitle: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: spacing.xs,
  },
  bodyText: {
    color: colors.textPrimary,
    fontSize: 14,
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
    color: colors.gold,
    fontSize: 13,
    fontWeight: "600",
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
  submissionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  graderPanel: {
    gap: 4,
    paddingBottom: spacing.sm,
    paddingLeft: spacing.sm,
    borderLeftWidth: 2,
    borderLeftColor: colors.border,
  },
  submitBtn: {
    marginTop: spacing.xs,
  },
  error: {
    color: colors.coral,
    fontSize: 13,
    textAlign: "center",
  },
});
