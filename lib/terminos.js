import AsyncStorage from '@react-native-async-storage/async-storage';

const CLAVE = 'terminos_aceptados_v1';

export async function leerTerminosAceptados() {
  try {
    return (await AsyncStorage.getItem(CLAVE)) === '1';
  } catch (e) {
    return false;
  }
}

export async function guardarTerminosAceptados() {
  try {
    await AsyncStorage.setItem(CLAVE, '1');
  } catch (e) {
    console.log('TERMINOS guardar falló', e.message);
  }
}