import AsyncStorage from '@react-native-async-storage/async-storage';

const CLAVE = 'presentacion_vista_v1';

export async function leerPresentacionVista() {
  try {
    return (await AsyncStorage.getItem(CLAVE)) === '1';
  } catch (e) {
    return true; // si falla la lectura, no molestar al usuario
  }
}

export async function guardarPresentacionVista() {
  try {
    await AsyncStorage.setItem(CLAVE, '1');
  } catch (e) {}
}