import { Tabs, TabSlot, TabList, TabTrigger } from "expo-router/ui";
import { StyleSheet, Text, View } from "react-native";

import { AppLockGate } from "../../src/components/AppLockGate";
import { ScreenBackground } from "../../src/components/ScreenBackground";
import { FloatingTabBar, type TabConfig } from "../../src/components/FloatingTabBar";

const MENTOR_TABS: TabConfig[] = [
  { name: "students", href: "/(mentor)/students", label: "Students", icon: "people-outline", iconActive: "people" },
  {
    name: "sessions",
    href: "/(mentor)/sessions",
    label: "Sessions",
    icon: "calendar-outline",
    iconActive: "calendar",
  },
  {
    name: "grading",
    href: "/(mentor)/grading",
    label: "Grading",
    icon: "checkmark-done-outline",
    iconActive: "checkmark-done",
  },
  {
    name: "assignments",
    href: "/(mentor)/assignments",
    label: "Assignments",
    icon: "clipboard-outline",
    iconActive: "clipboard",
  },
  { name: "profile", href: "/(mentor)/profile", label: "Profile", icon: "person-outline", iconActive: "person" },
];

export default function MentorTabsLayout() {
  return (
    <AppLockGate>
      <View style={styles.fill}>
        <ScreenBackground />
        <Tabs>
          <TabSlot />
          <TabList style={styles.hidden}>
            {MENTOR_TABS.map((tab) => (
              <TabTrigger key={tab.name} name={tab.name} href={tab.href}>
                <Text>{tab.label}</Text>
              </TabTrigger>
            ))}
          </TabList>
          <FloatingTabBar tabs={MENTOR_TABS} />
        </Tabs>
      </View>
    </AppLockGate>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  hidden: {
    display: "none",
  },
});
