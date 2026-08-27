import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { createMentorLink, createParentLink, listUsers } from "../../src/api/admin";
import { ApiError } from "../../src/api/client";
import { Card } from "../../src/components/Card";
import { PrimaryButton } from "../../src/components/PrimaryButton";
import { SectionHeader } from "../../src/components/SectionHeader";
import { useAuth } from "../../src/hooks/useAuth";
import { colors, spacing } from "../../src/theme/tokens";
import type { AdminUserResponse } from "../../src/types/admin";

type LinkType = "parent" | "mentor";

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
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't create the link. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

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
