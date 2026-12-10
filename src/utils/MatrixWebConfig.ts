/*
* @file: MatrixWebConfig
* @author: Matrix·张 qfmy_zhang@163.com
* @date: 2026-12-10 12:21:08
* @description: 配置文件
*/
export class MatrixWebConfig {
    private constructor() {}

    // public static getDepartOptions(){
    //     return [
    //         {value: '0',label: '经典蓝'},
    //         {value: '1',label: '暗夜黑'},
    //         {value: '2',label: '青山墨'},
    //         {value: '3',label: '中国红'}
    //     ];
    // }
    public static getDepartOptions(){
        return [
            '心病科', '肺病科', '儿科', '妇产科', '急诊科', '重症医学科','针灸科',
            '康复科','骨伤科','普外肛肠科','内一科','脑病科','血透室','内三科',
             '护理部','药剂科', '检验科', '影像科', '医务科', '信息科', '行政办公室'
        ];
    }
    public static getEducation(){
        return [
            '博士研究生', '硕士研究生', '本科', '大专', '中专', '其他'
        ];
    }
}