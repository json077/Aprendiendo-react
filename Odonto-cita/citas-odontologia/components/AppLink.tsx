import { Href, Link } from "expo-router";
import { PropsWithChildren } from "react";
import { StyleProp, ViewStyle } from "react-native";
import AppPressable from "./AppPressable";

type AppLinkProps = PropsWithChildren<{
  href: Href | string;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}>;

export default function AppLink({
  href,
  children,
  style,
  onPress,
}: AppLinkProps) {
  return (
    <Link href={href as Href} asChild onPress={onPress}>
      <AppPressable style={style}>
        {children}
      </AppPressable>
    </Link>
  );
}
