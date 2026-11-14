export interface Credenciales {
  correo: string;
  password: string;
}

export interface Credencial {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}

export interface RegistroCliente extends Credenciales {
  nombre: string;
}
