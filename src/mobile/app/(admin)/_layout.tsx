import { Tabs, TabSlot, TabList, TabTrigger } from "expo-router/ui";
import { StyleSheet, Text, View } from "react-native";

import { AppLockGate } from "../../src/components/AppLockGate";
import { ScreenBackground } from "../../src/components/ScreenBackground";
import { FloatingTabBar, type TabConfig } from "../../src/components/FloatingTabBar";

const ADMIN_TABS: TabConfig[] = [
  {
    name: "overview",
    href: "/(admin)/overview",
    label: "Overview",
    icon: "stats-chart-outline",
    iconActive: "stats-chart",
  },
  { name: "users", href: "/(admin)/users", label: "Users", icon: "people-outline", iconActive: "people" },
  {
    name: "content",
    href: "/(admin)/content",
    label: "Content",
    icon: "library-outline",
    iconActive: "library",
  },
  { name: "profile", href: "/(admin)/profile", label: "Profile", icon: "person-outline", iconActive: "person" },
];

export default function AdminTabsLayout() {
  return (
    <AppLockGate>
      <View style={styles.fill}>
        <ScreenBackground />
        <Tabs>
          <TabSlot />
          <TabList style={styles.hidden}>
            {ADMIN_TABS.map((tab) => (
              <TabTrigger key={tab.name} name={tab.name} href={tab.href}>
                <Text>{tab.label}</Text>
              </TabTrigger>
            ))}
          </TabList>
          <FloatingTabBar tabs={ADMIN_TABS} />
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
