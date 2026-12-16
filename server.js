
require("dotenv").config();

const express = require("express");
const path = require("path");

const app = express();

const PORT = process.env.PORT || 8787;
const MODEL = process.env.REPLICATE_MODEL || "minimax/video-01";

app.use(express.json({ limit: "18mb" }));
app.use(express.static(__dirname));

// API шалгах
app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    configured: Boolean(process.env.REPLICATE_API_TOKEN)
  });
});

// AI видео үүсгэх
app.post("/api/generate", async (req, res) => {
  try {
    const token = process.env.REPLICATE_API_TOKEN;

    if (!token) {
      return res.status(503).json({
        error: "API түлхүүр тохируулаагүй байна."
      });
    }

    const { image, prompt } = req.body;

    if (!image || !/^data:image\/(png|jpeg|webp);base64,/.test(image)) {
      return res.status(400).json({
        error: "Зураг буруу байна."
      });
    }

    const response = await fetch(
      `https://api.replicate.com/v1/models/${MODEL}/predictions`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Prefer: "wait=1"
        },
        body: JSON.stringify({
          input: {
            prompt: prompt,
            first_frame_image: image
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.detail || "AI алдаа гарлаа."
      });
    }

    res.json({
      id: data.id,
      status: data.status,
      output: data.output || null
    });

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

// Видео үр дүн шалгах
app.get("/api/predictions/:id", async (req, res) => {
  try {
    const token = process.env.REPLICATE_API_TOKEN;

    if (!token) {
      return res.status(503).json({
        error: "API token байхгүй."
      });
    }

    const response = await fetch(
      `https://api.replicate.com/v1/predictions/${encodeURIComponent(req.params.id)}`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.detail || "Үр дүн авахад алдаа гарлаа."
      });
    }

    res.json({
      id: data.id,
      status: data.status,
      output: data.output || null,
      error: data.error || null
    });

  } catch (error) {
    res.status(500).json({
      error: error.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`MotionAI: http://localhost:${PORT}`);
});
