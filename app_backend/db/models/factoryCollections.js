const bcrypt = require("bcrypt");

module.exports = (sequelize, DataTypes) => {
    const factoryCollection = sequelize.define('factory_collections',{
        id:{
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
        },
        factory_id:{
            type: DataTypes.INTEGER,
            references:{
                model: 'factories',
                key: 'id'
            }
        },
        collection_id:{
            type: DataTypes.INTEGER,
            references:{
                model: 'collections',
                key: 'id'
            }
        }

    }, {
        underscored: true,
        timestamps: true,
    });

    return factoryCollection;
}