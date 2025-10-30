const {surveyQuestions, surveyAnswers} = require("../db/models");
const path = require("path");
const { Op, fn, col, literal, where } = require("sequelize");
const fs = require("fs");
const { errorResponse, successResponse } = require("../utils/responseHandler.js");
const { errorName, successName } = require("../utils/constants.js");
const getErrorCode = require("../utils/error.js");
const validator = require("validator");

const allowedTypes = ["text", "textarea", "select", "checkbox", "radio"];

const create = async (req, res) => {

    try {

        const { question_text, type, options, restrictions} = req.body;

        if (!question_text || !type ) {
            return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
        }

        if (!allowedTypes.includes(type)) {
            return errorResponse(res, getErrorCode(errorName.INVALIDTYPES));
        }

        const existing = await surveyQuestions.findOne({ where: { [Op.and]: [{ question_text },{ type } ] } });

        if (existing) return errorResponse(res, getErrorCode(errorName.QUESTIONALREADYEXIST));

        if (["select", "checkbox", "radio"].includes(type) && (!options || !Array.isArray(options))) {
            return errorResponse(res, getErrorCode(errorName.OPTIONSREQUIRED));
        }

        if (["text", "textarea"].includes(type) && options) {
            return errorResponse(res,  getErrorCode(errorName.OPTIONSNOTALLOWED));
        }
        
        const surveyQuestion = await surveyQuestions.create({ question_text, type, options: options ?? null, restrictions:restrictions ?? null});
        
        return successResponse(
            res,
            successName.CREATED,
            {
                surveyQuestion: surveyQuestion
            },
            200
        );
    } catch (error) {
        console.error(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }

};

const submit = async (req, res) => {

    try {

        const { answers} = req.body;

        if (!answers || !Array.isArray(answers)) {
            return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
        }

        const loggedInUser = req.user;
        const  user_id = loggedInUser.id;

        const questionIds = answers.map(a => a.question_id);

        const activeQuestions = await surveyQuestions.findAll({
            where: { id: questionIds, is_active: true },
        });
        

        if (activeQuestions.length !== questionIds.length) {
            return errorResponse(res, getErrorCode(errorName.INVALIDQUESTIONID));
        }
        // console.log(activeQuestions);return false;
       // Check required questions
        const missingRequired = activeQuestions
            .filter(q => q.restrictions && q.restrictions.required === true)
            .some(q => {
                const ans = answers.find(a => a.question_id === q.id);
                return !ans || ans.answer_text === undefined || 
                    (Array.isArray(ans.answer_text) && ans.answer_text.length === 0) ||
                    (typeof ans.answer_text === 'string' && ans.answer_text.trim() === '');
            });

        if (missingRequired) {
            return errorResponse(res, getErrorCode(errorName.REQUIREDQUESTIONMISSING));
        }

        const surveyAnswer = answers.map(ans => ({
            user_id,
            question_id: ans.question_id,
            answer_text: JSON.stringify(ans.answer_text),
        }));
        
        await surveyAnswers.bulkCreate(surveyAnswer);

        return successResponse(
            res,
            successName.SUBMITTED,
            {
                surveyAnswers: surveyAnswers
            },
            200
        );
    } catch (error) {
        console.error(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }

};

const get = async (req, res) => {
    try {
        const search = req.query.search ? req.query.search.trim() : '';
        const is_active = req.query.is_active ? req.query.is_active.trim() : '';
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        const whereCondition = {};

        if (search) {
            whereCondition.question_text = where(
                fn('LOWER', col('question_text')),
                {
                    [Op.like]: `%${search.toLowerCase()}%`
                }
            );
        }

        if (is_active) {
            whereCondition.is_active = is_active; 
        }

        const { rows: surveyQuestion, count } = await surveyQuestions.findAndCountAll({
            where: whereCondition,
            limit,
            offset,
            order: [['id', 'DESC']]
        });

        return res.status(200).json({
        data: surveyQuestion,
        pagination: {
            total: count,
            page,
            limit,
            totalPages: Math.ceil(count / limit)
        }
        });
    } catch (error) {
        console.error(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

const getForm = async (req, res) => {

    try {
        const search = req.query.search ? req.query.search.trim() : '';
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        const whereCondition = {};

        if (search) {
            whereCondition.question_text = where(
                fn('LOWER', col('question_text')),
                {
                    [Op.like]: `%${search.toLowerCase()}%`
                }
            );
        }

        whereCondition.is_active = true; 

        const { rows: surveyQuestion, count } = await surveyQuestions.findAndCountAll({
            where: whereCondition,
            limit,
            offset,
            order: [['id', 'DESC']]
        });

        return res.status(200).json({
        data: surveyQuestion,
        pagination: {
            total: count,
            page,
            limit,
            totalPages: Math.ceil(count / limit)
        }
        });
    } catch (error) {
        console.error(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }

};

const update = async (req, res) => {
    try {

        const { id,  question_text, type, options, restrictions} = req.body;

        const surveyQuestion = await surveyQuestions.findByPk(id);
        if (!surveyQuestion) {
            return errorResponse(res, getErrorCode(errorName.NOTFOUND));
        }

        if (!question_text || !type ) {
            return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
        }

        if (!allowedTypes.includes(type)) {
            return errorResponse(res, getErrorCode(errorName.INVALIDTYPES));
        }
        if (["select", "checkbox", "radio"].includes(type) && (!options || !Array.isArray(options))) {
            return errorResponse(res, getErrorCode(errorName.OPTIONSREQUIRED));
        }

        if (["text", "textarea"].includes(type) && options) {
            return errorResponse(res,  getErrorCode(errorName.OPTIONSNOTALLOWED));
        }


        if (question_text && type) {
            const existing = await surveyQuestions.findOne({
                where: {
                question_text,
                type,
                id: { [Op.ne]: surveyQuestion.id }
                }
            });

            if (existing) {
                return errorResponse(res, getErrorCode(errorName.QUESTIONALREADYEXIST));
            }
        }
        
        // const brand = await brands.create({ name, email, address, phone, logo, type_id, user_id});
        surveyQuestion.question_text = question_text ?? surveyQuestion.question_text;
        surveyQuestion.type = type ?? surveyQuestion.type;
        surveyQuestion.options = options ?? surveyQuestion.options;
        surveyQuestion.restrictions = restrictions ?? surveyQuestion.restrictions;

        await surveyQuestion.save();


        return successResponse(
            res,
            successName.UPDATED,
            {
                surveyQuestion: surveyQuestion
            },
            200
        );

    } catch (error) {
        console.error(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

const modify = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(id)) {
        return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
    }

    const surveyQuestion = await surveyQuestions.findByPk(id);

    if (!surveyQuestion) {
       return errorResponse(res, getErrorCode(errorName.NOTFOUND));
    }

    surveyQuestion.is_active = !surveyQuestion.is_active;
    await surveyQuestion.save();

    return successResponse(
      res,
      successName.SURVEYQUESTIONUPDATED,
      {
         surveyQuestion: surveyQuestion
      },
      200
    );
  } catch (error) {

    return errorResponse(res, {
      message: "Something went wrong while updating the user.",
    });
  }
};
const survey_response = async (req, res) => {
    try {
        const search = req.query.search ? req.query.search.trim().toLowerCase() : '';
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;

        // Fetch all answers (filtering by search will be done in JS)
        const { rows, count } = await surveyAnswers.findAndCountAll({
            include: [{
                model: surveyQuestions,
                attributes: ["question_text"]
            }],
            limit,
            offset,
            order: [['id', 'DESC']]
        });

        // Decode answer_text and filter by search if provided
        let formattedRows = rows.map(row => {
            const obj = row.toJSON();
            let parsedAnswer;

            try {
                parsedAnswer = JSON.parse(obj.answer_text);

                // Convert object like {"0": "Option"} to array
                if (parsedAnswer && typeof parsedAnswer === 'object' && !Array.isArray(parsedAnswer)) {
                    parsedAnswer = Object.values(parsedAnswer);
                }
            } catch (e) {
                // Not JSON → keep as string
                parsedAnswer = obj.answer_text;
            }

            return { ...obj, answer_text: parsedAnswer };
        });

        // Apply search filter
        if (search) {
            formattedRows = formattedRows.filter(row => {
                const answersArray = Array.isArray(row.answer_text)
                    ? row.answer_text.map(a => String(a).toLowerCase())
                    : [String(row.answer_text).toLowerCase()];

                const questionText = row.survey_question?.question_text?.toLowerCase() || '';

                // Match search in answer or question text
                return questionText.includes(search) || answersArray.some(a => a.includes(search));
            });
        }

        return res.status(200).json({
            data: formattedRows,
            pagination: {
                total: formattedRows.length,
                page,
                limit,
                totalPages: Math.ceil(formattedRows.length / limit)
            }
        });

    } catch (error) {
        console.error(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

module.exports = {
    create,
    update,
    modify,
    get,
    getForm,
    submit,
    survey_response
};