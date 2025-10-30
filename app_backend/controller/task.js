const {tasks, taskTypes} = require("../db/models");
const Sequelize = require("sequelize");
const { Op, fn, col, where,literal ,json } = Sequelize;
const { errorResponse, successResponse } = require("../utils/responseHandler.js");
const { errorName, successName } = require("../utils/constants.js");
const getErrorCode = require("../utils/error.js");
const validator = require("validator");


const create = async(req,res) => {
    try {
        const {task_name,task_description,start_date,status,task_type_id,repeating_availability,reminder} =req.body;
        const loggedInUser = req.user;
        const user_id =  loggedInUser.id;
        const allowedStatus = ['To Do','In Progress','Completed'];
        
        if(!task_name || !start_date || !status || !task_type_id){
            return errorResponse(res,getErrorCode(errorName.INVALIDDETAILS));
        }
        const task_type = await taskTypes.findByPk(task_type_id);
        if(!task_type){
            return errorResponse(res,getErrorCode(errorName.TASKTYPENOTFOUND));
        }
        if(!task_type.is_active){
            return errorResponse(res,getErrorCode(errorName.TASKTYPEINACTIVE));
        }
        if(!allowedStatus.includes(status)){
            return errorResponse(res,getErrorCode(errorName.INVALIDSTATUS));
        } 
        if (!validator.isLength(task_name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z0-9\s\W]+$/.test(task_name.trim())) {
          return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
        }

        const task = await tasks.create({task_name,task_description,user_id,start_date,status,task_type_id,repeating_availability,reminder});
        const taskWithType = await tasks.findByPk(task.id, {
            include: [
                {
                    model: taskTypes,
                    as: "task_type",
                },
            ],
        });
        return successResponse(res, successName.CREATED, { task: taskWithType }, 200);

    } catch (error) {
        console.log(error);
        return errorResponse(res,getErrorCode(errorName.INTERNALSERVER));
    }
};

const get = async (req, res) => {
  try {
    const search = req.query.search ? req.query.search.trim() : '';
    const task_type_id = parseInt(req.query.task_type);
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const filter_type = req.query.filter_type;
    const offset = (page - 1) * limit;
    const loggedInUser = req.user;
    const user_id = loggedInUser.id;
    const whereCondition = { user_id };

    // 🔹 Filter by task type
    if (task_type_id) whereCondition.task_type_id = task_type_id;

    // 🔹 Date filters (day/week/month)
    if (filter_type) {
      if (filter_type === "day") {
        whereCondition[Op.and] = [literal(`DATE("start_date") = CURRENT_DATE`)];
      } else if (filter_type === "week") {
        whereCondition[Op.and] = [literal(`DATE_TRUNC('week', "start_date") = DATE_TRUNC('week', CURRENT_DATE)`)];
      } else if (filter_type === "month") {
        whereCondition[Op.and] = [literal(`DATE_TRUNC('month', "start_date") = DATE_TRUNC('month', CURRENT_DATE)`)]; 
      }
    }

    // 🔹 Search filter
    if (search) {
      const columns = ["task_name", "task_description"];
      whereCondition[Op.or] = [
        ...columns.map(colName =>
          where(fn("LOWER", col(colName)), {
            [Op.like]: `%${search.toLowerCase()}%`
          })
        ),
        where(fn("CAST", col("start_date"), "TEXT"), {
          [Op.like]: `%${search}%`
        })
      ];
    }

    // 🔹 Fetch paginated tasks
    const { rows: task, count } = await tasks.findAndCountAll({
      where: whereCondition,
      limit,
      offset,
      order: [["start_date", "asc"]],
      include: [
        {
          model: taskTypes,
          as: "task_type"
        }
      ]
    });

    // 🔹 Calculate progress
    const totalTasks = await tasks.count({ where: whereCondition });
    const completeTasks = await tasks.count({
      where: { ...whereCondition, status: "Completed" }
    });

    // 🔹 Prepare response data
    const data = {
      tasks: task,
      progress: `${completeTasks}/${totalTasks}`,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit)
      }
    };

    // ✅ Unified success response (same as order API)
    return successResponse(res, successName.SUCCESS, data, 200);

  } catch (error) {
    console.error("❌ Task list error:", error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};


const update = async(req,res) => {
    try {
        const{id,status,task_name,task_description,start_date,task_type_id,repeating_availability,reminder} =  req.body;
        const loggedInUser = req.user;
        const user_id = loggedInUser.id;
        const allowedStatus = ['To Do','In Progress','Completed'];

        if(!id){
            return errorResponse(res,getErrorCode(errorName.INVALIDDETAILS));
        }
        if(!allowedStatus.includes(status)){
            return errorResponse(res,getErrorCode(errorName.INVALIDSTATUS));
        }   
        const task = await tasks.findByPk(id);
        if(!task){
            return errorResponse(res,getErrorCode(errorName.NOTFOUND));
        }
        const task_type = await taskTypes.findByPk(task_type_id);
        if(!task_type){
            return errorResponse(res,getErrorCode(errorName.TASKTYPENOTFOUND));
        }
        task.task_name = task_name ?? tasks.task_name;
        task.task_description =  task_description ?? tasks.task_description;
        task.start_date = start_date ?? tasks.start_date;
        task.task_type_id = task_type_id ?? tasks.task_type_id;
        task.repeating_availability =  repeating_availability ?? tasks.repeating_availability;
        task.reminder =  reminder ?? tasks.reminder;
        task.status = status ?? tasks.status;
        
        await task.save();
        return successResponse(res,successName.UPDATED,{
            task:task
        },200);
    } catch (error) {
        console.log(error);
        return errorResponse(res,getErrorCode(errorName.INTERNALSERVER));
    }
};

module.exports = {create,get,update};