import { Schema, model } from 'mongoose';

const aiCommentarySchema = new Schema(
  {
    matchId: { type: String, required: true },
    ballId: { type: Schema.Types.ObjectId, ref: 'Ball', required: true },
    ballSeq: { type: Number, required: true },
    commentary: { type: String, required: true },
    source: { type: String, enum: ['ai', 'fallback'], default: 'fallback' },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

aiCommentarySchema.index({ ballId: 1 }, { unique: true });
aiCommentarySchema.index({ matchId: 1, ballSeq: 1 });

export const AICommentary = model('AICommentary', aiCommentarySchema);
