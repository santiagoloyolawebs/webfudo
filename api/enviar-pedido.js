// Archivo: /api/enviar-pedido.js

export default async function handler(req, res) {
    // 1. Solo aceptamos peticiones POST desde tu carrito
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Método no permitido' });
    }

    const pedidoWeb = req.body; // Aquí llega el carrito, total, dirección, etc.

    // AQUI PONDRÁS TUS CREDENCIALES DE FUDO (Se recomienda usar Variables de Entorno en Vercel)
    const CLIENT_ID = 'MDAwMDI6MzUzMzM0'; 
    const CLIENT_SECRET = 'KBiCpvyjd9SKH8zBGt2CcBKo';

    try {
        // 2. AUTENTICACIÓN: Pedimos la llave temporal a Fudo
        const authResponse = await fetch('https://api.fu.do/v1/oauth/token', { // Verifica esta URL en la doc de Fudo
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                client_id: CLIENT_ID,
                client_secret: CLIENT_SECRET,
                grant_type: 'client_credentials'
            })
        });

        const authData = await authResponse.json();
        
        if (!authResponse.ok) {
            throw new Error('Error al autenticar con Fudo: ' + authData.message);
        }

        const token = authData.access_token;

        // 3. ADAPTAR EL PEDIDO: Convertimos tu carrito al formato que Fudo entiende
        // NOTA: La estructura exacta de "fudoSale" dependerá de la documentación oficial de Fudo.
        const fudoSale = {
            deliveryType: pedidoWeb.delivery === 'Envío a domicilio' ? 'DELIVERY' : 'TAKE_AWAY',
            customer: {
                address: pedidoWeb.address || ''
            },
            paymentMethods: [
                { name: pedidoWeb.payment, amount: pedidoWeb.total }
            ],
            items: pedidoWeb.cart.map(item => ({
                productId: item.id, // ¡IMPORTANTE! Este ID debe coincidir con el ID interno de Fudo
                quantity: item.qty,
                price: item.precio
            }))
        };

        // 4. ENVIAR LA VENTA: Inyectamos el pedido en la caja
        const saleResponse = await fetch('https://api.fu.do/v1/sales', { // Verifica esta URL en la doc
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` 
            },
            body: JSON.stringify(fudoSale)
        });

        const saleData = await saleResponse.json();

        if (!saleResponse.ok) {
            throw new Error('Error al inyectar la venta en Fudo: ' + JSON.stringify(saleData));
        }

        // 5. RESPONDER A TU WEB: Éxito
        return res.status(200).json({ success: true, message: 'Pedido enviado a la caja con éxito', fudoId: saleData.id });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, error: error.message });
    }
}