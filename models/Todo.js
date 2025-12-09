import mongoose from 'mongoose';

const todoSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, '할일 제목은 필수입니다.'],
      trim: true,
      maxlength: [200, '제목은 200자를 초과할 수 없습니다.'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, '설명은 1000자를 초과할 수 없습니다.'],
      default: '',
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true, // createdAt, updatedAt 자동 생성
    collection: 'todos',
  }
);

// 삭제되지 않은 할일만 조회하는 인덱스
todoSchema.index({ isDeleted: 1, createdAt: -1 });

// 삭제되지 않은 할일만 조회하는 메서드
todoSchema.statics.findActive = function () {
  return this.find({ isDeleted: false });
};

// 완료된 할일만 조회하는 메서드
todoSchema.statics.findCompleted = function () {
  return this.find({ isDeleted: false, isCompleted: true });
};

// 미완료 할일만 조회하는 메서드
todoSchema.statics.findPending = function () {
  return this.find({ isDeleted: false, isCompleted: false });
};

const Todo = mongoose.model('Todo', todoSchema);

export default Todo;

