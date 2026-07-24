// api/predict.js (เวอร์ชันอัปเดตโมเดลฟรีล่าสุด)
export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { houseName, starNumber, baseNumber } = req.body;
    const apiKey = process.env.GEMINI_API_KEY; 

    if (!apiKey) {
        return res.status(500).json({ error: '🚨 ยังไม่ได้ตั้งค่ารหัส GEMINI_API_KEY บน Vercel' });
    }

    const prompt = `คุณคือโหราจารย์ผู้เชี่ยวชาญศาสตร์เลข 7 ตัว 4 ฐาน 
จงทำนายดวงชะตาเจาะลึกใน ภพ "${houseName}" ที่ตกเลขดาว "${starNumber}" โดยมีฐานกำลังรองรับคือเลข "${baseNumber}" 
จงวิเคราะห์ความหมายให้ออกมาเป็นคำทำนายภาษาไทยที่นุ่มลึก สละสลวย (ความยาวประมาณ 3-4 บรรทัด)`;

   // ... โค้ดส่วนบนเหมือนเดิม ...
try {
    // 🚀 ทดลองเปลี่ยนจาก gemini-2.0-flash เป็น gemini-2.0-flash-lite หรือ gemini-2.5-flash
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            contents: [{
                parts: [{ text: prompt }]
            }]
        })
    });
// ... โค้ดส่วนล่างเหมือนเดิม ...

        const data = await response.json();
        
        if (data.error) {
            return res.status(500).json({ error: `Gemini แจ้งข้อผิดพลาด: ${data.error.message}` });
        }

        if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
            const aiPrediction = data.candidates[0].content.parts[0].text;
            return res.status(200).json({ prediction: aiPrediction });
        } else {
            return res.status(500).json({ error: 'โครงสร้างการตอบกลับของ Gemini ผิดปกติ', details: data });
        }

    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
}