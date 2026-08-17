import { Tabs, TabSlot, TabList, TabTrigger } from "expo-router/ui";
import { StyleSheet, Text, View } from "react-native";

import { AppLockGate } from "../../src/components/AppLockGate";
import { ScreenBackground } from "../../src/components/ScreenBackground";
import { FloatingTabBar, TABS } from "../../src/components/FloatingTabBar";

export default function AppTabsLayout() {
  return (
    <AppLockGate>
      <View style={styles.fill}>
        <ScreenBackground />
        <Tabs>
          <TabSlot />
          <TabList style={styles.hidden}>
            {TABS.map((tab) => (
              <TabTrigger key={tab.name} name={tab.name} href={tab.href}>
                <Text>{tab.label}</Text>
              </TabTrigger>
            ))}
          </TabList>
          <FloatingTabBar />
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
