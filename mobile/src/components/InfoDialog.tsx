import { StyleSheet } from "react-native";
import { Button, Dialog, Portal, Text } from "react-native-paper";

type Props = {
  visible: boolean;
  title: string;
  message: string;
  buttonLabel: string;
  onClose: () => void;
};

// Bitta tugmali xabar oynasi (Alert.alert o'rniga; web'da ham ishlaydi)
export function InfoDialog({
  visible,
  title,
  message,
  buttonLabel,
  onClose,
}: Props) {
  return (
    <Portal>
      <Dialog style={styles.dialog} visible={visible} onDismiss={onClose}>
        <Dialog.Title>{title}</Dialog.Title>
        <Dialog.Content>
          <Text variant="bodyLarge">{message}</Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button
            mode="contained"
            onPress={onClose}
            contentStyle={{ height: 52, paddingHorizontal: 8 }}
          >
            {buttonLabel}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  dialog: {
    maxWidth: 600,
    alignSelf: "center",
    width: "100%",
  },
});
