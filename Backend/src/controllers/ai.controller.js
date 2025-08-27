// Backend/src/controllers/ai.controller.js
import aiService from "../services/ai.service.js";

// export const getAiReview = async (req, res) => {
//     try {
//         const prompt = req.body.code;  
//         const response = await aiService(prompt);  
//         res.status(200).json({ response });
//     } catch (error) {
//         res.status(500).json({ error: error.message });
//     }
// };


export const getAiReview = async (req, res) => {
  try {
    const { code } = req.body;
    
    // Input validation
    if (!code || typeof code !== 'string') {
      return res.status(400).json({ 
        error: 'Code is required and must be a string' 
      });
    }
    
    if (code.length > 10000) {
      return res.status(400).json({ 
        error: 'Code is too long. Maximum 10,000 characters allowed.' 
      });
    }
    
    const review = await aiService(code);
    res.status(200).json({ review });
  } catch (error) {
    console.error('AI Review Error:', error);
    res.status(500).json({ 
      error: 'Failed to generate review. Please try again.' 
    });
  }
};