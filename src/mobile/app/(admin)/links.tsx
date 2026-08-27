import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  createMentorLink,
  createParentLink,
  deleteMentorLink,
  deleteParentLink,
  listMentorLinks,
  listParentLinks,
  listUsers,
  updateMentorLink,
  updateParentLink,
} from "../../src/api/admin";
import { ApiError } from "../../src/api/client";
import { Card } from "../../src/components/Card";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import { SectionHeader } from "../../src/components/SectionHeader";
import { useAuth } from "../../src/hooks/useAuth";
import { colors, spacing } from "../../src/theme/tokens";
import type { AdminUserResponse, MentorLink, ParentLink } from "../../src/types/admin";

type LinkType = "parent" | "mentor";
type ExistingLink = ParentLink | MentorLink;

export default function AdminLinks() {
  const { token } = useAuth();
  const [linkType, setLinkType] = useState<LinkType>("parent");
  const [candidates, setCandidates] = useState<AdminUserResponse[]>([]);
  const [students, setStudents] = useState<AdminUserResponse[]>([]);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [links, setLinks] = useState<ExistingLink[]>([]);
  const [linksLoading, setLinksLoading] = useState(true);
  const [linksError, setLinksError] = useState<string | null>(null);
  const [reassigningLinkId, setReassigningLinkId] = useState<string | null>(null);
  const [reassignStudentId, setReassignStudentId] = useState<string | null>(null);
  const [linkActionError, setLinkActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    listUsers(token, linkType).then((data) => {
      setCandidates(data);
      setSelectedCandidateId(null);
    });
  }, [token, linkType]);

  useEffect(() => {
    if (!token) return;
    listUsers(token, "student").then(setStudents);
  }, [token]);

  const reloadLinks = useCallback(() => {
    if (!token) return;
    const load = linkType === "parent" ? listParentLinks(token) : listMentorLinks(token);
    load
      .then((data) => {
        setLinks(data);
        setLinksError(null);
      })
      .catch((err) => {
        setLinksError(err instanceof ApiError ? err.message : "Couldn't load existing links.");
      })
      .finally(() => {
        setLinksLoading(false);
        setReassigningLinkId(null);
      });
  }, [token, linkType]);

  useEffect(() => {
    reloadLinks();
  }, [reloadLinks]);

  const handleLink = async () => {
    if (!token || !selectedCandidateId || !selectedStudentId) return;
    setError(null);
    setSuccess(false);
    setSubmitting(true);
    try {
      if (linkType === "parent") {
        await createParentLink(selectedCandidateId, selectedStudentId, token);
      } else {
        await createMentorLink(selectedCandidateId, selectedStudentId, token);
      }
      setSuccess(true);
      setSelectedCandidateId(null);
      setSelectedStudentId(null);
      reloadLinks();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't create the link. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReassign = async (linkId: string) => {
    if (!token || !reassignStudentId) return;
    setLinkActionError(null);
    try {
      if (linkType === "parent") {
        await updateParentLink(linkId, reassignStudentId, token);
      } else {
        await updateMentorLink(linkId, reassignStudentId, token);
      }
      setReassigningLinkId(null);
      setReassignStudentId(null);
      reloadLinks();
    } catch (err) {
      setLinkActionError(
        err instanceof ApiError ? err.message : "Couldn't reassign the link. Please try again.",
      );
    }
  };

  const handleDelete = async (linkId: string) => {
    if (!token) return;
    setLinkActionError(null);
    try {
      if (linkType === "parent") {
        await deleteParentLink(linkId, token);
      } else {
        await deleteMentorLink(linkId, token);
      }
      reloadLinks();
    } catch (err) {
      setLinkActionError(
        err instanceof ApiError ? err.message : "Couldn't remove the link. Please try again.",
      );
    }
  };

  const candidateName = (id: string) =>
    candidates.find((c) => c.id === id)?.full_name ?? id;
  const studentName = (id: string) => students.find((s) => s.id === id)?.full_name ?? id;

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.content}>
        <SectionHeader title="Link a Student" />

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <Card style={styles.card}>
            <Text style={styles.label}>Link Type</Text>
            <View style={styles.chipRow}>
              {(["parent", "mentor"] as LinkType[]).map((type) => (
                <Chip
                  key={type}
                  label={type === "parent" ? "Parent" : "Mentor"}
                  selected={linkType === type}
                  onPress={() => setLinkType(type)}
                />
              ))}
            </View>

            <Text style={styles.label}>{linkType === "parent" ? "Parent" : "Mentor"}</Text>
            <View style={styles.chipRow}>
              {candidates.map((user) => (
                <Chip
                  key={user.id}
                  label={user.full_name ?? user.email}
                  selected={selectedCandidateId === user.id}
                  onPress={() => setSelectedCandidateId(user.id)}
                />
              ))}
              {candidates.length === 0 ? (
                <Text style={styles.emptyText}>No {linkType}s found.</Text>
              ) : null}
            </View>

            <Text style={styles.label}>Student</Text>
            <View style={styles.chipRow}>
              {students.map((user) => (
                <Chip
                  key={user.id}
                  label={user.full_name ?? user.email}
                  selected={selectedStudentId === user.id}
                  onPress={() => setSelectedStudentId(user.id)}
                />
              ))}
              {students.length === 0 ? <Text style={styles.emptyText}>No students found.</Text> : null}
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}
            {success ? <Text style={styles.success}>Link created.</Text> : null}

            <PrimaryButton
              label="Create Link"
              onPress={handleLink}
              loading={submitting}
              disabled={!selectedCandidateId || !selectedStudentId}
              style={styles.submitBtn}
            />
          </Card>

          <Card style={styles.card}>
            <Text style={styles.sectionTitle}>
              Existing {linkType === "parent" ? "Parent" : "Mentor"} Links
            </Text>

            {linksLoading ? <Text style={styles.emptyText}>Loading links...</Text> : null}
            {linksError ? <Text style={styles.error}>{linksError}</Text> : null}
            {linkActionError ? <Text style={styles.error}>{linkActionError}</Text> : null}
            {!linksLoading && links.length === 0 ? (
              <Text style={styles.emptyText}>No {linkType} links yet.</Text>
            ) : null}

            {links.map((link) => (
              <View key={link.id} style={styles.linkRow}>
                <Text style={styles.linkText}>
                  {candidateName("parent_id" in link ? link.parent_id : link.mentor_id)} → {studentName(link.student_id)}
                </Text>

                {reassigningLinkId === link.id ? (
                  <View style={styles.chipRow}>
                    {students.map((s) => (
                      <Chip
                        key={s.id}
                        label={s.full_name ?? s.email}
                        selected={reassignStudentId === s.id}
                        onPress={() => setReassignStudentId(s.id)}
                      />
                    ))}
                    <Text style={styles.linkAction} onPress={() => handleReassign(link.id)}>
                      Save
                    </Text>
                    <Text
                      style={styles.linkAction}
                      onPress={() => {
                        setReassigningLinkId(null);
                        setReassignStudentId(null);
                      }}
                    >
                      Cancel
                    </Text>
                  </View>
                ) : (
                  <View style={styles.chipRow}>
                    <Text
                      style={styles.linkAction}
                      onPress={() => {
                        setReassigningLinkId(link.id);
                        setReassignStudentId(link.student_id);
                      }}
                    >
                      Reassign
                    </Text>
                    <Text style={styles.linkActionDanger} onPress={() => handleDelete(link.id)}>
                      Remove
                    </Text>
                  </View>
                )}
              </View>
            ))}
          </Card>
        </ScrollView>
      </View>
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
  content: {
    flex: 1,
    padding: spacing.lg,
    paddingBottom: 0,
    gap: spacing.lg,
  },
  scroll: {
    paddingBottom: 140,
  },
  card: {
    gap: spacing.sm,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: spacing.sm,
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
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: "700",
    marginBottom: spacing.xs,
  },
  linkRow: {
    gap: 6,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  linkText: {
    color: colors.textPrimary,
    fontSize: 13,
  },
  linkAction: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: "700",
    paddingVertical: 6,
  },
  linkActionDanger: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: "700",
    paddingVertical: 6,
  },
  error: {
    color: colors.coral,
    fontSize: 13,
  },
  success: {
    color: colors.mint,
    fontSize: 13,
    fontWeight: "600",
  },
  submitBtn: {
    marginTop: spacing.md,
  },
});
