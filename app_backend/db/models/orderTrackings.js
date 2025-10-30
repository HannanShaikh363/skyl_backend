const { Sequelize, DataTypes } = require("sequelize");

module.exports = (Sequelize,DataTypes)=>{
    const orderTrackings = Sequelize.define('order_trackings',{
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        order_id:{
            type:DataTypes.INTEGER,
            allowNull:false,
            reference:{
                moder:'orders',
                key:'id'
            }
        },
        status:{
            type:DataTypes.STRING(50),
            allowNull:false
        }
    },{
        underscored: true,
        timestamps: true,
    });
    orderTrackings.associate=(models) => {
         orderTrackings.belongsTo(models.orders,{foreignKey:"order_id",as:"order"});
    };
    return orderTrackings;
}