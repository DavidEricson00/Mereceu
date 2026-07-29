import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Colors } from '@/constants/colors';

interface Props {
  title?: string; // opcional — se tiver título (ex: "Entrar na conta")
}

export default function AuthHeader({ title }: Props) {
  return (
    <View style={styles.header}>
      <TouchableOpacity onPress={() => router.back()} style={{ padding: 8 }}>
        <Image
          source={require('@/assets/images/seta-voltar.png')}
          style={styles.backIcon}
          resizeMode="contain"
        />
      </TouchableOpacity>
      {title
        ? <Text style={styles.title}>{title}</Text>
        : <Image
            source={require('@/assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
      }
      <View style={{ width: 20 }} />
    </View>
  );
}

const styles = StyleSheet.create({
    header: { 
        flexDirection: 'row', 
        alignItems: 'center', 
        justifyContent: 'space-between', 
        backgroundColor: Colors.background, 
        paddingHorizontal: 24, 
        paddingTop: 12, 
        paddingBottom: 8, 
    }, 
    backIcon: { width: 20, height: 20 },
    logo: { width: 160, height: 50 }, 
    title: { 
        fontSize: 16, 
        fontWeight: '700', 
        color: Colors.primary, 
    }, 
});