// Cole aqui o objeto firebaseConfig do seu projeto (Firebase Console > Configurações do projeto > Seus aplicativos).
export const firebaseConfig = {
apiKey: "AIzaSyDvbGRR30c5FPkcjtBJZwpU0LVhSfIgsfE",
  authDomain: "canal-de-relatos-a89d8.firebaseapp.com",
  projectId: "canal-de-relatos-a89d8",
  storageBucket: "canal-de-relatos-a89d8.firebasestorage.app",
  messagingSenderId: "941456315146",
  appId: "1:941456315146:web:f67d467e9d3f0235f8a0f3"
};
export const configurado = () =>
  Object.values(firebaseConfig).every(v => v && !String(v).includes("COLE_AQUI"));
