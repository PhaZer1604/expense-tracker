import { Redirect } from 'expo-router';
import { Platform } from 'react-native';

/** Unknown URLs: web always lands on the login page; native goes home. */
export default function NotFound() {
  return <Redirect href={Platform.OS === 'web' ? '/login' : '/'} />;
}
