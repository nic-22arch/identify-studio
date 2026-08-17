import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { addSessionNote, completeSession, listSessions } from "../../../src/api/mentor";
import { Badge } from "../../../src/components/Badge";
import { Card } from "../../../src/components/Card";
import { PrimaryButton } from "../../../src/components/PrimaryButton";
import { SectionHeader } from "../../../src/components/SectionHeader";
import { Skeleton } from "../../../src/components/Skeleton";
import { TextField } from "../../../src/components/TextField";
import { useAuth } from "../../../src/hooks/useAuth";
import { colors, spacing, statusColors } from "../../../src/theme/tokens";
import type { MentorSession, SessionStatus } from "../../../src/types/mentor";

const SESSION_STATUS_LABEL: Record<SessionStatus, string> = {
  scheduled: "Scheduled",
  completed: "Completed",
  cancelled: "Cancelled",
};

export default function MentorSessionDetail() {
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const { token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<MentorSession | null>(null);
  const [completing, setCompleting] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);

  useEffect(() => {
    if (!token || !sessionId) return;
    let cancelled = false;
    (async () => {
      const sessions = await listSessions(token);
      if (cancelled) return;
      setSession(sessions.find((s) => s.id === sessionId) ?? null);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [token, sessionId]);

  const handleComplete = async () => {
    if (!token || !session) return;
    setCompleting(true);
    try {
      const updated = await completeSession(session.id, token);
      setSession(updated);
    } finally {
      setCompleting(false);
    }
  };

  const handleSaveNote = async () => {
    if (!token || !session || !noteText.trim()) return;
    setSavingNote(true);
    try {
      await addSessionNote(session.id, noteText.trim(), token);
      setNoteText("");
      setNoteSaved(true);
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <SafeAreaView style={styles.fill}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
        </Pressable>
        <SectionHeader title="Session" />
      </View>

      {loading ? (
        <View style={styles.content}>
          <Skeleton height={120} radius={22} />
        </View>
      ) : !session ? (
        <View style={styles.content}>
          <Text style={styles.notFound}>This session couldn&apos;t be found.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Card style={styles.infoCard}>
            <Badge
              label={SESSION_STATUS_LABEL[session.status]}
              color={statusColors[session.status]}
            />
            <Text style={styles.infoTitle}>{new Date(session.scheduled_at).toLocaleString()}</Text>
            <Text style={styles.infoMeta}>{session.venue ?? "No venue set"}</Text>

            {session.status === "scheduled" ? (
              <PrimaryButton
                label="Mark Complete"
                onPress={handleComplete}
                loading={completing}
                style={styles.completeBtn}
              />
            ) : null}
          </Card>

          <View style={styles.noteSection}>
            <Text style={styles.groupTitle}>Add a Note</Text>
            <Card>
              <TextField placeholder="Session notes…" value={noteText} onChangeText={setNoteText} />
              <PrimaryButton
                label={noteSaved ? "Saved" : "Save Note"}
                onPress={handleSaveNote}
                loading={savingNote}
                disabled={!noteText.trim()}
                style={styles.saveNoteBtn}
              />
            </Card>
          </View>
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
  infoTitle: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: "700",
    marginTop: 4,
  },
  infoMeta: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  completeBtn: {
    marginTop: spacing.sm,
    alignSelf: "stretch",
  },
  noteSection: {
    gap: spacing.sm,
  },
  groupTitle: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  saveNoteBtn: {
    marginTop: spacing.sm,
  },
});
