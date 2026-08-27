import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  addSubmissionAttachment,
  deleteSubmissionAttachment,
  getMyAssignment,
  getMySubmission,
  listMySubmissionAttachments,
  submitAssignment,
} from "../../../src/api/assignments";
import { ApiError } from "../../../src/api/client";
import { Card } from "../../../src/components/Card";
import { GradeBadge } from "../../../src/components/GradeBadge";
import { PrimaryButton } from "../../../src/components/PrimaryButton";
import { SectionHeader } from "../../../src/components/SectionHeader";
import { Skeleton } from "../../../src/components/Skeleton";
import { useAuth } from "../../../src/hooks/useAuth";
import { colors, spacing } from "../../../src/theme/tokens";
import type { AssignmentDetail, AssignmentSubmission, SubmissionAttachment } from "../../../src/types/assignment";

export default function AssignmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [assignment, setAssignment] = useState<AssignmentDetail | null>(null);
  const [submission, setSubmission] = useState<AssignmentSubmission | null>(null);
  const [attachments, setAttachments] = useState<SubmissionAttachment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  const reload = useCallback(() => {
    if (!token || !id) return;
    Promise.all([getMyAssignment(id, token), getMySubmission(id, token)])
      .then(async ([assignmentData, submissionData]) => {
        setAssignment(assignmentData);
        setSubmission(submissionData);
        setAttachments(
          submissionData ? await listMySubmissionAttachments(submissionData.id, token) : [],
        );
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

  const handleSubmit = async () => {
    if (!token || !id) return;
    setError(null);
    setSubmitting(true);
    try {
      await submitAssignment(id, token);
      reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't submit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddFile = async () => {
    if (!token || !submission) return;
    const result = await DocumentPicker.getDocumentAsync({ multiple: true, copyToCacheDirectory: true });
    if (result.canceled) return;
    setUploading(true);
    try {
      for (const asset of result.assets) {
        await addSubmissionAttachment(
          submission.id,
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

  const handleRemoveFile = async (attachmentId: string) => {
    if (!token || !submission) return;
    try {
      await deleteSubmissionAttachment(submission.id, attachmentId, token);
      reload();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't remove the file. Please try again.");
    }
  };

  const isGraded = submission?.status === "graded";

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

          {assignment.attachments.length > 0 ? (
            <Card style={styles.card}>
              <Text style={styles.groupTitle}>From Your Mentor</Text>
              {assignment.attachments.map((attachment) => (
                <Text
                  key={attachment.id}
                  style={styles.fileName}
                  numberOfLines={1}
                  onPress={() => Linking.openURL(attachment.url)}
                >
                  {attachment.file_name}
                </Text>
              ))}
            </Card>
          ) : null}

          <Card style={styles.card}>
            <View style={styles.submissionHeader}>
              <Text style={styles.groupTitle}>Your Submission</Text>
              {submission ? <GradeBadge status={submission.status} /> : null}
            </View>

            {isGraded ? (
              <Text style={styles.bodyText}>
                Score: {submission?.score ?? "—"}
                {submission?.feedback ? ` · ${submission.feedback}` : ""}
              </Text>
            ) : (
              <>
                {attachments.map((attachment) => (
                  <View key={attachment.id} style={styles.fileRow}>
                    <Ionicons name="document-outline" size={18} color={colors.textMuted} />
                    <Text
                      style={styles.fileNameInline}
                      numberOfLines={1}
                      onPress={() => Linking.openURL(attachment.url)}
                    >
                      {attachment.file_name}
                    </Text>
                    <Pressable onPress={() => handleRemoveFile(attachment.id)} hitSlop={8}>
                      <Ionicons name="trash-outline" size={18} color={colors.coral} />
                    </Pressable>
                  </View>
                ))}

                {submission ? (
                  <Pressable style={styles.addFileButton} onPress={handleAddFile} disabled={uploading}>
                    <Ionicons name="attach-outline" size={18} color={colors.navy} />
                    <Text style={styles.addFileLabel}>{uploading ? "Uploading..." : "Add file"}</Text>
                  </Pressable>
                ) : null}

                {error ? <Text style={styles.error}>{error}</Text> : null}

                <PrimaryButton
                  label={submission ? "Resubmit" : "Submit Assignment"}
                  onPress={handleSubmit}
                  loading={submitting}
                  style={styles.submitBtn}
                />
              </>
            )}
          </Card>
        </ScrollView>
      )}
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
  submissionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  fileName: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: "600",
    paddingVertical: 4,
  },
  fileRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
  },
  fileNameInline: {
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
  error: {
    color: colors.coral,
    fontSize: 13,
    textAlign: "center",
  },
  submitBtn: {
    marginTop: spacing.sm,
  },
});
