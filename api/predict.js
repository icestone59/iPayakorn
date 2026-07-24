export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { houseName, starNumber, baseNumber } = req.body;
    const apiKey = process.env.OPENAI_API_KEY; 

    if (!apiKey) {
        console.error("🚨 [ERROR] Missing OPENAI_API_KEY variable on Vercel");
        return res.status(500).json({ error: '🚨 ยังไม่ได้ตั้งค่ารหัส OPENAI_API_KEY บน Vercel' });
    }

    const prompt = `คุณคือโหราจารย์ผู้เชี่ยวชาญศาสตร์เลข 7 ตัว 4 ฐาน 
จงทำนายดวงชะตาเจาะลึกใน ภพ "${houseName}" ที่ตกเลขดาว "${starNumber}" โดยมีฐานกำลังรองรับคือเลข "${baseNumber}" 
จงวิเคราะห์ความหมายให้ออกมาเป็นคำทำนายภาษาไทยที่นุ่มลึก สละสลวย (ความยาวประมาณ 3-4 บรรทัด)`;

    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.7
            })
        });

        const data = await response.json();
        
        // 💾 สั่งพ่นข้อมูลดิบลงหน้าจอ Vercel Logs ตรงๆ
        console.log("👉 OpenAI Response Data:", JSON.stringify(data));

        if (data.error) {
            return res.status(500).json({ error: `OpenAI ฟ้องว่า: ${data.error.message} (${data.error.code})` });
        }

        if (data.choices && data.choices[0]) {
            return res.status(200).json({ prediction: data.choices[0].message.content });
        } else {
            return res.status(500).json({ error: 'โครงสร้างการตอบกลับของ AI ผิดปกติ' });
        }

    } catch (error) {
        console.error("🚨 Catch Block Error:", error);
        return res.status(500).json({ error: error.message });
    }
}