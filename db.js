import mongoose from 'mongoose';

let pendiente = null;

function uriMongo() {
    return process.env.MONGODB_URI || process.env.MONGO_URI || '';
}

export function conectarDB() {
    if (mongoose.connection.readyState === 1) return Promise.resolve(mongoose);
    if (pendiente) return pendiente;

    const uri = uriMongo();
    if (!uri) {
        const error = new Error('Falta MONGODB_URI en las variables de entorno.');
        pendiente = Promise.reject(error);
        return pendiente;
    }

    pendiente = mongoose
        .connect(uri, { serverSelectionTimeoutMS: 20000 })
        .then(() => {
            console.log('✅ ¡Conectado a MongoDB Atlas exitosamente!');
            return mongoose;
        })
        .catch((error) => {
            pendiente = null;
            console.error('❌ Error conectando a MongoDB Atlas:', error.message);
            throw error;
        });

    return pendiente;
}

conectarDB().catch(() => {});

export default mongoose;
