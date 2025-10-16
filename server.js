
const express = require('express');
const fileUpload = require('express-fileupload');
const cors = require('cors');
const path = require('path');
const Stripe = require('stripe');
const { Configuration, OpenAIApi } = require('openai');
const app = express();
app.use(cors());
app.use(fileUpload());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const openai = new OpenAIApi(new Configuration({ apiKey: process.env.OPENAI_API_KEY }));
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

app.post('/process-cv', async (req, res) => {
    try {
        let text = req.body.text || '';
        if (req.files && req.files.file) {
            text = req.files.file.data.toString('utf8');
        }
        if (!text) return res.status(400).json({ processedText: 'No CV provided' });
        const completion = await openai.chat.completions.create({
            model: 'gpt-4',
            messages: [
                { role: 'system', content: 'Enhance and restructure CV professionally.' },
                { role: 'user', content: text }
            ]
        });
        const processedText = completion.choices[0].message.content;
        res.json({ processedText });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error processing CV' });
    }
});

app.post('/pay', async (req, res) => {
    try {
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            mode: 'payment',
            line_items: [{ price_data: { currency: 'usd', product_data: { name: 'CV Enhancement' }, unit_amount: 300 }, quantity: 1 }],
            success_url: `${process.env.FRONTEND_URL}/success.html`,
            cancel_url: `${process.env.FRONTEND_URL}/cancel.html`
        });
        res.json({ url: session.url });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Stripe error' });
    }
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, () => console.log(`CVBooster running on port ${PORT}`));
