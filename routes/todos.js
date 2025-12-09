import express from 'express';
import mongoose from 'mongoose';
import Todo from '../models/Todo.js';

const router = express.Router();

// 전체 할일 목록 조회
router.get('/', async (req, res) => {
  try {
    const { completed, deleted } = req.query;

    let query = {};

    // 완료 여부 필터링
    if (completed === 'true') {
      query.isCompleted = true;
    } else if (completed === 'false') {
      query.isCompleted = false;
    }

    // 삭제 여부 필터링 (기본적으로 삭제되지 않은 것만 조회)
    if (deleted === 'true') {
      query.isDeleted = true;
    } else {
      query.isDeleted = false;
    }

    const todos = await Todo.find(query)
      .sort({ createdAt: -1 }) // 최신순 정렬
      .lean();

    res.status(200).json({
      success: true,
      message: '할일 목록을 조회했습니다.',
      count: todos.length,
      data: todos,
    });
  } catch (error) {
    console.error('할일 목록 조회 오류:', error);
    res.status(500).json({
      success: false,
      message: '할일 목록 조회 중 오류가 발생했습니다.',
      error: error.message,
    });
  }
});

// 특정 할일 조회
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // MongoDB ObjectId 형식 검증
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: '유효하지 않은 할일 ID입니다.',
      });
    }

    const todo = await Todo.findById(id);

    if (!todo) {
      return res.status(404).json({
        success: false,
        message: '할일을 찾을 수 없습니다.',
      });
    }

    res.status(200).json({
      success: true,
      message: '할일을 조회했습니다.',
      data: todo,
    });
  } catch (error) {
    console.error('할일 조회 오류:', error);
    res.status(500).json({
      success: false,
      message: '할일 조회 중 오류가 발생했습니다.',
      error: error.message,
    });
  }
});

// 할일 생성
router.post('/', async (req, res) => {
  try {
    const { title, description } = req.body;

    // 제목 검증
    if (!title || title.trim() === '') {
      return res.status(400).json({
        success: false,
        message: '할일 제목은 필수입니다.',
      });
    }

    // 할일 생성
    const todo = new Todo({
      title: title.trim(),
      description: description ? description.trim() : '',
    });

    const savedTodo = await todo.save();

    res.status(201).json({
      success: true,
      message: '할일이 생성되었습니다.',
      data: savedTodo,
    });
  } catch (error) {
    console.error('할일 생성 오류:', error);
    res.status(500).json({
      success: false,
      message: '할일 생성 중 오류가 발생했습니다.',
      error: error.message,
    });
  }
});

// 할일 수정
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, isCompleted } = req.body;

    // MongoDB ObjectId 형식 검증
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: '유효하지 않은 할일 ID입니다.',
      });
    }

    // 할일 존재 여부 확인
    const todo = await Todo.findById(id);

    if (!todo) {
      return res.status(404).json({
        success: false,
        message: '할일을 찾을 수 없습니다.',
      });
    }

    // 수정할 데이터 준비
    const updateData = {};

    if (title !== undefined) {
      if (title.trim() === '') {
        return res.status(400).json({
          success: false,
          message: '할일 제목은 비어있을 수 없습니다.',
        });
      }
      updateData.title = title.trim();
    }

    if (description !== undefined) {
      updateData.description = description.trim();
    }

    if (isCompleted !== undefined) {
      if (typeof isCompleted !== 'boolean') {
        return res.status(400).json({
          success: false,
          message: '완료 여부는 boolean 타입이어야 합니다.',
        });
      }
      updateData.isCompleted = isCompleted;
    }

    // 수정할 데이터가 없는 경우
    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: '수정할 데이터가 없습니다.',
      });
    }

    // 할일 수정
    const updatedTodo = await Todo.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: '할일이 수정되었습니다.',
      data: updatedTodo,
    });
  } catch (error) {
    console.error('할일 수정 오류:', error);
    res.status(500).json({
      success: false,
      message: '할일 수정 중 오류가 발생했습니다.',
      error: error.message,
    });
  }
});

// 할일 삭제 (소프트 삭제)
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { permanent } = req.query; // 쿼리 파라미터로 완전 삭제 여부 확인

    // MongoDB ObjectId 형식 검증
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: '유효하지 않은 할일 ID입니다.',
      });
    }

    // 할일 존재 여부 확인
    const todo = await Todo.findById(id);

    if (!todo) {
      return res.status(404).json({
        success: false,
        message: '할일을 찾을 수 없습니다.',
      });
    }

    // 이미 삭제된 할일인지 확인
    if (todo.isDeleted && permanent !== 'true') {
      return res.status(400).json({
        success: false,
        message: '이미 삭제된 할일입니다.',
      });
    }

    // 완전 삭제 (permanent=true인 경우)
    if (permanent === 'true') {
      await Todo.findByIdAndDelete(id);
      return res.status(200).json({
        success: true,
        message: '할일이 완전히 삭제되었습니다.',
      });
    }

    // 소프트 삭제 (isDeleted를 true로 설정)
    const deletedTodo = await Todo.findByIdAndUpdate(
      id,
      { $set: { isDeleted: true } },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: '할일이 삭제되었습니다.',
      data: deletedTodo,
    });
  } catch (error) {
    console.error('할일 삭제 오류:', error);
    res.status(500).json({
      success: false,
      message: '할일 삭제 중 오류가 발생했습니다.',
      error: error.message,
    });
  }
});

export default router;

