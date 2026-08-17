import { Tabs, TabSlot, TabList, TabTrigger } from "expo-router/ui";
import { StyleSheet, Text, View } from "react-native";

import { AppLockGate } from "../../src/components/AppLockGate";
import { ScreenBackground } from "../../src/components/ScreenBackground";
import { FloatingTabBar, type TabConfig } from "../../src/components/FloatingTabBar";

const PARENT_TABS: TabConfig[] = [
  { name: "students", href: "/(parent)/students", label: "Students", icon: "people-outline", iconActive: "people" },
  { name: "profile", href: "/(parent)/profile", label: "Profile", icon: "person-outline", iconActive: "person" },
];

export default function ParentTabsLayout() {
  return (
    <AppLockGate>
      <View style={styles.fill}>
        <ScreenBackground />
        <Tabs>
          <TabSlot />
          <TabList style={styles.hidden}>
            {PARENT_TABS.map((tab) => (
              <TabTrigger key={tab.name} name={tab.name} href={tab.href}>
                <Text>{tab.label}</Text>
              </TabTrigger>
            ))}
          </TabList>
          <FloatingTabBar tabs={PARENT_TABS} />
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
