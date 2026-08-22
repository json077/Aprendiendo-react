import { PropsWithChildren } from "react";
import {
    Pressable,
    PressableProps,
    PressableStateCallbackType,
    StyleProp,
    ViewStyle,
} from "react-native";

type AppPressableProps = PropsWithChildren<PressableProps> & {
  style?: StyleProp<ViewStyle>;
};

export default function AppPressable({
  children,
  style,
  disabled,
  onPress,
  ...props
}: AppPressableProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={disabled ? undefined : onPress}
      {...props}
      style={(state: PressableStateCallbackType) => [
        typeof style === "function" ? style(state) : style,
        {
          cursor: "pointer",
        },
        state.pressed && !disabled && { opacity: 0.8 },
        disabled && { opacity: 0.5 },
      ]}
    >
      {children}
    </Pressable>
  );
}
